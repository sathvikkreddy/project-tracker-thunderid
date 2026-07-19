export type Permission =
  | "org:read"
  | "project:read"
  | "project:create"
  | "issue:read"
  | "issue:create"
  | "issue:update"
  | "ai-assistant:use"
  | "ai-issue:summarize"
  | "ai-issue:create";

export type RoleKey = "owner" | "manager" | "viewer";

export type IssueStatus = "Todo" | "In Progress" | "Blocked" | "Done";

export type DemoUser = {
  id: string;
  name: string;
  email: string;
  thunderIdUsername: string;
  subject?: string;
};

export type Role = {
  key: RoleKey;
  name: string;
  description: string;
  permissions: Permission[];
};

export type Membership = {
  userId: string;
  organizationId: string;
  roles: RoleKey[];
};

export type Organization = {
  id: string;
  name: string;
  slug: string;
  description: string;
};

export type Project = {
  id: string;
  organizationId: string;
  key: string;
  name: string;
  description: string;
};

export type Issue = {
  id: string;
  projectId: string;
  key: string;
  title: string;
  description: string;
  status: IssueStatus;
  assigneeId: string;
  priority: "Low" | "Medium" | "High";
  createdBy: string;
};

export type AuditEvent = {
  id: string;
  at: string;
  actorType: "human" | "ai-agent";
  actor: string;
  action: string;
  target: string;
  outcome: "allowed" | "denied";
  permissions: Permission[];
};

export type DashboardData = {
  viewer: DemoUser;
  authSource: "thunderid";
  tokenSubject: string;
  organizations: Organization[];
  selectedOrganization: Organization;
  projects: Project[];
  selectedProject: Project;
  issues: Issue[];
  memberships: Membership[];
  roles: Role[];
  permissions: Permission[];
  auditEvents: AuditEvent[];
};
