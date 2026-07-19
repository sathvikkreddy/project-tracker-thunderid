import { NextResponse } from "next/server";
import { z } from "zod";
import {
  addAuditEvent,
  addProject,
  getAuthorizationContext,
  getDashboardData,
  requirePermissions
} from "@/lib/store";

const schema = z.object({
  organizationId: z.string(),
  name: z.string().min(3),
  key: z.string().min(2).max(5),
  description: z.string().min(3)
});

export async function POST(request: Request) {
  const { grantedPermissions, viewer } = await getAuthorizationContext();
  const payload = schema.parse(await request.json());
  const decision = requirePermissions(grantedPermissions, ["project:create"]);

  if (!decision.allowed) {
    addAuditEvent({
      actorType: "human",
      actor: viewer.name,
      action: "attempted project creation",
      target: payload.organizationId,
      outcome: "denied",
      permissions: ["project:create"]
    });
    const data = await getDashboardData(payload.organizationId);
    return NextResponse.json(
      { error: `Permission required: ${decision.missing.join(", ")}`, ...data },
      { status: 403 }
    );
  }

  const project = addProject(payload);
  addAuditEvent({
    actorType: "human",
    actor: viewer.name,
    action: "created project",
    target: project.key,
    outcome: "allowed",
    permissions: ["project:create"]
  });

  return NextResponse.json(await getDashboardData(payload.organizationId, project.id));
}
