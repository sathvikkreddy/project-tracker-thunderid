import { NextResponse } from "next/server";
import { z } from "zod";
import {
  addAuditEvent,
  addIssue,
  getAuthorizationContext,
  getDashboardData,
  getProject,
  requirePermissions
} from "@/lib/store";

const schema = z.object({
  projectId: z.string(),
  title: z.string().min(3),
  description: z.string().min(3),
  priority: z.enum(["Low", "Medium", "High"]),
  assigneeId: z.string()
});

export async function POST(request: Request) {
  const { grantedPermissions, viewer } = await getAuthorizationContext();
  const payload = schema.parse(await request.json());
  const project = getProject(payload.projectId);

  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  const decision = requirePermissions(grantedPermissions, ["issue:create"]);
  if (!decision.allowed) {
    addAuditEvent({
      actorType: "human",
      actor: viewer.name,
      action: "attempted issue creation",
      target: project.key,
      outcome: "denied",
      permissions: ["issue:create"]
    });
    const data = await getDashboardData(project.organizationId, project.id);
    return NextResponse.json(
      { error: `Permission required: ${decision.missing.join(", ")}`, ...data },
      { status: 403 }
    );
  }

  addIssue({ ...payload, createdBy: viewer.id });
  addAuditEvent({
    actorType: "human",
    actor: viewer.name,
    action: "created issue",
    target: project.key,
    outcome: "allowed",
    permissions: ["issue:create"]
  });

  return NextResponse.json(await getDashboardData(project.organizationId, project.id));
}
