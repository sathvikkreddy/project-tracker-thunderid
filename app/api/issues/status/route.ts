import { NextResponse } from "next/server";
import { z } from "zod";
import {
  addAuditEvent,
  getAuthorizationContext,
  getDashboardData,
  getIssue,
  getProject,
  requirePermissions,
  updateIssueStatus
} from "@/lib/store";

const schema = z.object({
  issueId: z.string(),
  status: z.enum(["Todo", "In Progress", "Blocked", "Done"])
});

export async function PATCH(request: Request) {
  const { grantedPermissions, viewer } = await getAuthorizationContext();
  const payload = schema.parse(await request.json());
  const issue = getIssue(payload.issueId);

  if (!issue) {
    return NextResponse.json({ error: "Issue not found" }, { status: 404 });
  }

  const project = getProject(issue.projectId);
  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  const decision = requirePermissions(grantedPermissions, ["issue:update"]);
  if (!decision.allowed) {
    addAuditEvent({
      actorType: "human",
      actor: viewer.name,
      action: "attempted issue update",
      target: issue.key,
      outcome: "denied",
      permissions: ["issue:update"]
    });
    const data = await getDashboardData(project.organizationId, project.id);
    return NextResponse.json(
      { error: `Permission required: ${decision.missing.join(", ")}`, ...data },
      { status: 403 }
    );
  }

  updateIssueStatus(issue.id, payload.status);
  addAuditEvent({
    actorType: "human",
    actor: viewer.name,
    action: "updated issue status",
    target: issue.key,
    outcome: "allowed",
    permissions: ["issue:update"]
  });

  return NextResponse.json(await getDashboardData(project.organizationId, project.id));
}
