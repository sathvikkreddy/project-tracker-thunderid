import { auditEvents, demoUsers, issues, memberships, organizations, projects, roles } from "./seed";
import { getAuthenticatedViewer, requirePermissions as requireThunderIDPermissions } from "./thunderid-auth";
import type { AuditEvent, DashboardData, Issue, IssueStatus, Permission, Project } from "./types";

const mutableIssues: Issue[] = [...issues];
const mutableProjects: Project[] = [...projects];
const mutableAuditEvents: AuditEvent[] = [...auditEvents];

export async function getViewer() {
  const viewer = await getAuthenticatedViewer();
  return viewer.user;
}

export function permissionsFor(userId: string, organizationId: string): Permission[] {
  const membership = memberships.find(
    (candidate) => candidate.userId === userId && candidate.organizationId === organizationId
  );

  if (!membership) {
    return [];
  }

  const permissionSet = new Set<Permission>();
  for (const roleKey of membership.roles) {
    roles.find((role) => role.key === roleKey)?.permissions.forEach((permission) => {
      permissionSet.add(permission);
    });
  }

  return Array.from(permissionSet).sort();
}

export function hasPermission(userId: string, organizationId: string, permission: Permission) {
  return permissionsFor(userId, organizationId).includes(permission);
}

export function requirePermissions(
  grantedPermissions: Permission[],
  requiredPermissions: Permission[]
) {
  return requireThunderIDPermissions(grantedPermissions, requiredPermissions);
}

export async function getDashboardData(
  organizationId?: string,
  projectId?: string
): Promise<DashboardData> {
  const auth = await getAuthenticatedViewer();
  const viewer = auth.user;
  const visibleOrganizations = organizations.filter((organization) =>
    memberships.some(
      (membership) => membership.userId === viewer.id && membership.organizationId === organization.id
    ) && auth.permissions.includes("org:read")
  );
  const selectedOrganization =
    visibleOrganizations.find((organization) => organization.id === organizationId) ?? visibleOrganizations[0];
  if (!selectedOrganization) {
    throw new Error("This ThunderID user has no Project Tracker organization membership or org:read scope.");
  }
  const visibleProjects = mutableProjects.filter(
    (project) =>
      project.organizationId === selectedOrganization.id &&
      auth.permissions.includes("project:read")
  );
  const selectedProject = visibleProjects.find((project) => project.id === projectId) ?? visibleProjects[0];
  if (!selectedProject) {
    throw new Error("This ThunderID user has no project:read access in the selected organization.");
  }
  const projectIssues = mutableIssues.filter((issue) => issue.projectId === selectedProject.id);

  return {
    viewer,
    authSource: "thunderid",
    tokenSubject: auth.claims.sub ?? viewer.id,
    organizations: visibleOrganizations,
    selectedOrganization,
    projects: visibleProjects,
    selectedProject,
    issues: projectIssues,
    memberships,
    roles,
    permissions: auth.permissions,
    auditEvents: mutableAuditEvents.slice(0, 8)
  };
}

export async function getAuthorizationContext() {
  const auth = await getAuthenticatedViewer();
  return {
    grantedPermissions: auth.permissions,
    viewer: auth.user
  };
}

export function getProject(projectId: string) {
  return mutableProjects.find((project) => project.id === projectId);
}

export function getIssuesForProject(projectId: string) {
  return mutableIssues.filter((issue) => issue.projectId === projectId);
}

export function getIssue(issueId: string) {
  return mutableIssues.find((issue) => issue.id === issueId);
}

export function addIssue(params: {
  projectId: string;
  title: string;
  description: string;
  priority: Issue["priority"];
  assigneeId: string;
  createdBy: string;
}) {
  const project = getProject(params.projectId);
  if (!project) {
    throw new Error("Project not found");
  }

  const issueNumber = mutableIssues.filter((issue) => issue.projectId === params.projectId).length + 101;
  const issue: Issue = {
    id: `issue-${Date.now()}`,
    projectId: params.projectId,
    key: `${project.key}-${issueNumber}`,
    title: params.title,
    description: params.description,
    status: "Todo",
    assigneeId: params.assigneeId,
    priority: params.priority,
    createdBy: params.createdBy
  };

  mutableIssues.unshift(issue);
  return issue;
}

export function updateIssueStatus(issueId: string, status: IssueStatus) {
  const issue = mutableIssues.find((candidate) => candidate.id === issueId);
  if (!issue) {
    throw new Error("Issue not found");
  }

  issue.status = status;
  return issue;
}

export function addProject(params: {
  organizationId: string;
  name: string;
  key: string;
  description: string;
}) {
  const project: Project = {
    id: `project-${Date.now()}`,
    organizationId: params.organizationId,
    name: params.name,
    key: params.key.toUpperCase().slice(0, 5),
    description: params.description
  };
  mutableProjects.unshift(project);
  return project;
}

export function addAuditEvent(event: Omit<AuditEvent, "id" | "at">) {
  const auditEvent: AuditEvent = {
    ...event,
    id: `audit-${Date.now()}`,
    at: new Date().toISOString()
  };
  mutableAuditEvents.unshift(auditEvent);
  return auditEvent;
}

export const allDemoUsers = demoUsers;
