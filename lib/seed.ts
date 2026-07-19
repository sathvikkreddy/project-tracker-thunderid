import type {
  AuditEvent,
  DemoUser,
  Issue,
  Membership,
  Organization,
  Project,
  Role
} from "./types";

export const demoUsers: DemoUser[] = [
  {
    id: "user-ava",
    name: "Ava Owner",
    email: "ava.owner@example.com",
    thunderIdUsername: "ava.owner"
  },
  {
    id: "user-milo",
    name: "Milo Manager",
    email: "milo.manager@example.com",
    thunderIdUsername: "milo.manager"
  },
  {
    id: "user-nia",
    name: "Nia Viewer",
    email: "nia.viewer@example.com",
    thunderIdUsername: "nia.viewer"
  }
];

export const roles: Role[] = [
  {
    key: "owner",
    name: "Organization Owner",
    description: "Full project and issue administration for the organization.",
    permissions: [
      "org:read",
      "project:read",
      "project:create",
      "issue:read",
      "issue:create",
      "issue:update",
      "ai-assistant:use",
      "ai-issue:summarize",
      "ai-issue:create"
    ]
  },
  {
    key: "manager",
    name: "Project Manager",
    description: "Can create and update issues, including AI-created drafts.",
    permissions: [
      "org:read",
      "project:read",
      "issue:read",
      "issue:create",
      "issue:update",
      "ai-assistant:use",
      "ai-issue:summarize",
      "ai-issue:create"
    ]
  },
  {
    key: "viewer",
    name: "Viewer",
    description: "Can inspect projects but cannot change work or run AI tools.",
    permissions: [
      "org:read",
      "project:read",
      "issue:read"
    ]
  }
];

export const organizations: Organization[] = [
  {
    id: "org-acme",
    name: "Acme Identity Lab",
    slug: "acme",
    description: "Demo SaaS organization used to explain ThunderID authorization."
  },
  {
    id: "org-northwind",
    name: "Northwind Apps",
    slug: "northwind",
    description: "A second tenant to show organization-scoped membership."
  }
];

export const memberships: Membership[] = [
  { userId: "user-ava", organizationId: "org-acme", roles: ["owner"] },
  { userId: "user-milo", organizationId: "org-acme", roles: ["manager"] },
  { userId: "user-nia", organizationId: "org-acme", roles: ["viewer"] },
  { userId: "user-ava", organizationId: "org-northwind", roles: ["owner"] }
];

export const projects: Project[] = [
  {
    id: "project-auth",
    organizationId: "org-acme",
    key: "AUTH",
    name: "Agent Authorization",
    description: "Secure AI assistants that summarize work and create issues on behalf of users."
  },
  {
    id: "project-portal",
    organizationId: "org-acme",
    key: "PORT",
    name: "Customer Portal",
    description: "User-facing portal work used to demonstrate regular human authorization."
  },
  {
    id: "project-mobile",
    organizationId: "org-northwind",
    key: "MOB",
    name: "Mobile Launch",
    description: "Cross-tenant project visible only to Northwind members."
  }
];

export const issues: Issue[] = [
  {
    id: "issue-1",
    projectId: "project-auth",
    key: "AUTH-101",
    title: "Add consent copy for AI-created issues",
    description: "Explain why the assistant needs issue:create before it writes to the tracker.",
    status: "In Progress",
    assigneeId: "user-milo",
    priority: "High",
    createdBy: "user-ava"
  },
  {
    id: "issue-2",
    projectId: "project-auth",
    key: "AUTH-102",
    title: "Record agent and user in audit log",
    description: "Every AI tool call should show the human principal and assistant identity.",
    status: "Todo",
    assigneeId: "user-ava",
    priority: "High",
    createdBy: "user-milo"
  },
  {
    id: "issue-3",
    projectId: "project-auth",
    key: "AUTH-103",
    title: "Block viewer from AI mutation",
    description: "Viewer can read project state, but AI create issue must be denied server-side.",
    status: "Blocked",
    assigneeId: "user-nia",
    priority: "Medium",
    createdBy: "user-ava"
  },
  {
    id: "issue-4",
    projectId: "project-portal",
    key: "PORT-201",
    title: "Show tenant switcher",
    description: "Make organization boundaries obvious for the blog walkthrough.",
    status: "Done",
    assigneeId: "user-milo",
    priority: "Low",
    createdBy: "user-ava"
  },
  {
    id: "issue-5",
    projectId: "project-mobile",
    key: "MOB-301",
    title: "Prepare launch checklist",
    description: "Northwind-only project used to demonstrate tenant isolation.",
    status: "Todo",
    assigneeId: "user-ava",
    priority: "Medium",
    createdBy: "user-ava"
  }
];

export const auditEvents: AuditEvent[] = [
  {
    id: "audit-1",
    at: new Date(Date.now() - 1000 * 60 * 42).toISOString(),
    actorType: "human",
    actor: "Ava Owner",
    action: "updated issue status",
    target: "AUTH-101",
    outcome: "allowed",
    permissions: ["issue:update"]
  },
  {
    id: "audit-2",
    at: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
    actorType: "ai-agent",
    actor: "PROJECT-TRACKER-ASSISTANT on behalf of Milo Manager",
    action: "summarized project risk",
    target: "AUTH",
    outcome: "allowed",
    permissions: ["ai-assistant:use", "ai-issue:summarize"]
  },
  {
    id: "audit-3",
    at: new Date(Date.now() - 1000 * 60 * 8).toISOString(),
    actorType: "ai-agent",
    actor: "PROJECT-TRACKER-ASSISTANT on behalf of Nia Viewer",
    action: "attempted issue creation",
    target: "AUTH",
    outcome: "denied",
    permissions: ["ai-issue:create", "issue:create"]
  }
];
