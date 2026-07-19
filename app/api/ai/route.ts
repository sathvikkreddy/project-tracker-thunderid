import { gateway, generateText, stepCountIs, tool } from "ai";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  addAuditEvent,
  addIssue,
  getAuthorizationContext,
  getDashboardData,
  getIssuesForProject,
  getProject,
  requirePermissions
} from "@/lib/store";
import type { Permission } from "@/lib/types";

const assistantIdentity = "PROJECT-TRACKER-ASSISTANT";

const schema = z.object({
  projectId: z.string(),
  message: z.string().min(2)
});

export async function POST(request: Request) {
  const { grantedPermissions, viewer } = await getAuthorizationContext();
  const payload = schema.parse(await request.json());
  const project = getProject(payload.projectId);

  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  const assistantDecision = requirePermissions(grantedPermissions, [
    "ai-assistant:use",
    "project:read",
    "issue:read"
  ]);
  if (!assistantDecision.allowed) {
    addAuditEvent({
      actorType: "ai-agent",
      actor: `${assistantIdentity} on behalf of ${viewer.name}`,
      action: "attempted assistant use",
      target: project.key,
      outcome: "denied",
      permissions: ["ai-assistant:use"]
    });
    return NextResponse.json(
      {
        text: `Permission required: ${assistantDecision.missing.join(", ")}`,
        ...(await getDashboardData(project.organizationId, project.id))
      },
      { status: 403 }
    );
  }

  if (!process.env.AI_GATEWAY_API_KEY) {
    return NextResponse.json(
      {
        error: "AI Gateway is not configured. Set AI_GATEWAY_API_KEY to run assistant tool calls.",
        ...(await getDashboardData(project.organizationId, project.id))
      },
      { status: 503 }
    );
  }

  try {
    const issues = getIssuesForProject(project.id);
    const result = await generateText({
      model: gateway(process.env.AI_GATEWAY_MODEL ?? "openai/gpt-4o-mini"),
      system:
        "You are Project Tracker Assistant. Use tools for project summaries and issue creation. Keep responses short and explicit about authorization.",
      prompt: `User: ${viewer.name}\nProject: ${project.name}\nIssues: ${JSON.stringify(
        issues.map((issue) => ({
          key: issue.key,
          title: issue.title,
          status: issue.status,
          priority: issue.priority
        }))
      )}\nRequest: ${payload.message}`,
      tools: {
        summarizeProject: tool({
          description: "Summarize project status, blockers, and risks.",
          inputSchema: z.object({}),
          execute: async () => summarizeProject(viewer.name, grantedPermissions, project.id)
        }),
        createIssue: tool({
          description: "Create an issue after checking AI and human authorization.",
          inputSchema: z.object({
            title: z.string(),
            description: z.string(),
            priority: z.enum(["Low", "Medium", "High"]).default("Medium")
          }),
          execute: async ({ title, description, priority }) =>
            createIssueWithAi({
              userId: viewer.id,
              userName: viewer.name,
              grantedPermissions,
              organizationId: project.organizationId,
              projectId: project.id,
              projectKey: project.key,
              title,
              description,
              priority
            })
        })
      },
      stopWhen: stepCountIs(3)
    });

    return NextResponse.json({
      text: result.text,
      ...(await getDashboardData(project.organizationId, project.id))
    });
  } catch (error) {
    addAuditEvent({
      actorType: "ai-agent",
      actor: `${assistantIdentity} on behalf of ${viewer.name}`,
      action: "called AI Gateway",
      target: project.key,
      outcome: "denied",
      permissions: ["ai-assistant:use"]
    });

    return NextResponse.json(
      {
        error: `AI Gateway request failed: ${getReadableAiError(error)}`,
        ...(await getDashboardData(project.organizationId, project.id))
      },
      { status: getErrorStatus(error) }
    );
  }
}

function summarizeProject(userName: string, grantedPermissions: Permission[], projectId: string) {
  const project = getProject(projectId);
  const issues = getIssuesForProject(projectId);
  const decision = requirePermissions(grantedPermissions, ["ai-issue:summarize"]);

  if (!decision.allowed) {
    if (project) {
      addAuditEvent({
        actorType: "ai-agent",
        actor: `${assistantIdentity} on behalf of ${userName}`,
        action: "attempted project summary",
        target: project.key,
        outcome: "denied",
        permissions: ["ai-issue:summarize"]
      });
    }
    return `Permission required before the assistant can summarize issues: ${decision.missing.join(", ")}.`;
  }

  const blockers = issues.filter((issue) => issue.status === "Blocked");
  const open = issues.filter((issue) => issue.status !== "Done");

  if (project) {
    addAuditEvent({
      actorType: "ai-agent",
      actor: `${assistantIdentity} on behalf of ${userName}`,
      action: "summarized project",
      target: project.key,
      outcome: "allowed",
      permissions: ["ai-assistant:use", "ai-issue:summarize"]
    });
  }

  return `${project?.key ?? "Project"} has ${open.length} open issues and ${blockers.length} blocker${
    blockers.length === 1 ? "" : "s"
  }. Highest attention: ${open[0]?.title ?? "no active issue"}.`;
}

async function createIssueWithAi(params: {
  userId: string;
  userName: string;
  grantedPermissions: Permission[];
  organizationId: string;
  projectId: string;
  projectKey: string;
  title: string;
  description: string;
  priority: "Low" | "Medium" | "High";
}) {
  const decision = requirePermissions(params.grantedPermissions, [
    "ai-issue:create",
    "issue:create"
  ]);

  if (!decision.allowed) {
    addAuditEvent({
      actorType: "ai-agent",
      actor: `${assistantIdentity} on behalf of ${params.userName}`,
      action: "attempted issue creation",
      target: params.projectKey,
      outcome: "denied",
      permissions: ["ai-issue:create", "issue:create"]
    });
    return `Permission required before the assistant can create an issue: ${decision.missing.join(", ")}.`;
  }

  const issue = addIssue({
    projectId: params.projectId,
    title: params.title,
    description: params.description,
    priority: params.priority,
    assigneeId: params.userId,
    createdBy: params.userId
  });
  addAuditEvent({
    actorType: "ai-agent",
    actor: `${assistantIdentity} on behalf of ${params.userName}`,
    action: "created issue",
    target: issue.key,
    outcome: "allowed",
    permissions: ["ai-issue:create", "issue:create"]
  });

  return `Created ${issue.key}: ${issue.title}. The audit log records the assistant identity and ${params.userName} as the human principal.`;
}

function getErrorStatus(error: unknown) {
  if (typeof error === "object" && error && "statusCode" in error) {
    const statusCode = Number((error as { statusCode?: unknown }).statusCode);
    if (Number.isInteger(statusCode) && statusCode >= 400 && statusCode < 600) {
      return statusCode;
    }
  }

  return 502;
}

function getReadableAiError(error: unknown) {
  const responseBody = findStringProperty(error, "responseBody");
  if (responseBody) {
    try {
      const parsed = JSON.parse(responseBody) as { error?: { message?: string } };
      if (parsed.error?.message) {
        return parsed.error.message;
      }
    } catch {
      return responseBody;
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "The model provider returned an unexpected error.";
}

function findStringProperty(value: unknown, key: string): string | undefined {
  if (!value || typeof value !== "object") {
    return undefined;
  }

  const record = value as Record<string, unknown>;
  if (typeof record[key] === "string") {
    return record[key];
  }

  return findStringProperty(record.cause, key);
}
