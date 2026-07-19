"use client";

import {
  Bot,
  CheckCircle2,
  Circle,
  FolderKanban,
  KeyRound,
  Lock,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  UserCircle
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { displayPermission, PROJECT_TRACKER_PERMISSIONS } from "@/lib/permissions";
import type { DashboardData, Issue, IssueStatus, Permission } from "@/lib/types";

const statuses: IssueStatus[] = ["Todo", "In Progress", "Blocked", "Done"];

const permissionDescriptions: Record<Permission, string> = {
  "org:read": "View organizations",
  "project:read": "View projects",
  "project:create": "Create projects",
  "issue:read": "Read issues",
  "issue:create": "Create issues",
  "issue:update": "Update issue status",
  "ai-assistant:use": "Open the AI assistant",
  "ai-issue:summarize": "Let AI summarize work",
  "ai-issue:create": "Let AI create issues"
};

export function Dashboard({ data }: { data: DashboardData }) {
  const [issues, setIssues] = useState(data.issues);
  const [auditEvents, setAuditEvents] = useState(data.auditEvents);
  const [message, setMessage] = useState("");
  const [assistantResult, setAssistantResult] = useState(
    "Ask the assistant to summarize this project or create an issue. The API will check ThunderID before any tool runs."
  );
  const [isPending, startTransition] = useTransition();

  const permissionSet = useMemo(() => new Set(data.permissions), [data.permissions]);
  const canCreateIssue = permissionSet.has("issue:create");
  const canUpdateIssue = permissionSet.has("issue:update");
  const canUseAssistant = permissionSet.has("ai-assistant:use");
  const canCreateWithAi =
    permissionSet.has("ai-issue:create") &&
    permissionSet.has("issue:create");

  function refreshFromPayload(payload: { issues?: Issue[]; auditEvents?: DashboardData["auditEvents"] }) {
    if (payload.issues) {
      setIssues(payload.issues);
    }
    if (payload.auditEvents) {
      setAuditEvents(payload.auditEvents);
    }
  }

  function createIssue(formData: FormData) {
    startTransition(async () => {
      const response = await fetch("/api/issues", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          projectId: data.selectedProject.id,
          title: formData.get("title"),
          description: formData.get("description"),
          priority: formData.get("priority"),
          assigneeId: formData.get("assigneeId")
        })
      });
      const payload = await readJsonResponse(response);
      refreshFromPayload(payload);
    });
  }

  function updateStatus(issueId: string, status: IssueStatus) {
    startTransition(async () => {
      const response = await fetch("/api/issues/status", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ issueId, status })
      });
      const payload = await readJsonResponse(response);
      refreshFromPayload(payload);
    });
  }

  function askAssistant() {
    startTransition(async () => {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          projectId: data.selectedProject.id,
          message
        })
      });
      const payload = await readJsonResponse(response);
      setAssistantResult(payload.text ?? payload.error ?? "No assistant response.");
      refreshFromPayload(payload);
      setMessage("");
    });
  }

  return (
    <main className="min-h-screen bg-[#f7fafc]">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-4 px-5 py-3">
          <Link className="flex items-center gap-3 font-semibold text-ink" href="/">
            <FolderKanban className="text-fern" size={24} />
            Project Tracker
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-slate-500 sm:inline">ThunderID protected route</span>
            <Link
              className="rounded-md border border-line bg-white px-3 py-2 text-sm font-semibold text-ink"
              href="/"
            >
              Home
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1500px] grid-cols-1 gap-5 px-5 py-5 xl:grid-cols-[260px_minmax(0,1fr)_360px]">
        <aside className="space-y-5">
          <section className="rounded-lg border border-line bg-white p-4 shadow-panel">
            <div className="flex items-center gap-2">
              <UserCircle size={18} className="text-fern" />
              <h2 className="text-sm font-semibold uppercase tracking-normal text-slate-500">ThunderID user</h2>
            </div>
            <p className="mt-2 text-lg font-semibold text-ink">{data.viewer.name}</p>
            <p className="text-sm text-slate-500">{data.viewer.email}</p>
            <p className="mt-2 break-all text-xs text-slate-400">sub: {data.tokenSubject}</p>
          </section>

          <section className="rounded-lg border border-line bg-white p-4 shadow-panel">
            <h2 className="text-sm font-semibold uppercase tracking-normal text-slate-500">Organizations</h2>
            <div className="mt-3 space-y-2">
              {data.organizations.map((organization) => (
                <Link
                  className={`block rounded-md border px-3 py-2 text-sm font-medium ${
                    organization.id === data.selectedOrganization.id
                      ? "border-fern bg-[#eaf6f0] text-fern"
                      : "border-line text-slate-600 hover:bg-mist"
                  }`}
                  href={`/dashboard?org=${organization.id}`}
                  key={organization.id}
                >
                  {organization.name}
                </Link>
              ))}
            </div>
          </section>

          <section className="rounded-lg border border-line bg-white p-4 shadow-panel">
            <h2 className="text-sm font-semibold uppercase tracking-normal text-slate-500">Projects</h2>
            <div className="mt-3 space-y-2">
              {data.projects.map((project) => (
                <Link
                  className={`block rounded-md border px-3 py-2 text-sm font-medium ${
                    project.id === data.selectedProject.id
                      ? "border-ink bg-ink text-white"
                      : "border-line text-slate-600 hover:bg-mist"
                  }`}
                  href={`/dashboard?org=${data.selectedOrganization.id}&project=${project.id}`}
                  key={project.id}
                >
                  <span className="mr-2 rounded bg-white/20 px-1.5 py-0.5 text-xs">{project.key}</span>
                  {project.name}
                </Link>
              ))}
            </div>
          </section>
        </aside>

        <section className="min-w-0 space-y-5">
          <div className="rounded-lg border border-line bg-white p-5 shadow-panel">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
              <div>
                <p className="text-sm font-semibold text-fern">{data.selectedOrganization.name}</p>
                <h1 className="mt-1 text-3xl font-semibold text-ink">{data.selectedProject.name}</h1>
                <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
                  {data.selectedProject.description}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <Metric label="Issues" value={String(issues.length)} />
                <Metric label="Allowed scopes" value={String(data.permissions.length)} />
              </div>
            </div>
          </div>

          <PermissionPanel permissions={data.permissions} />

          <section className="grid gap-4 xl:grid-cols-4">
            {statuses.map((status) => (
              <div className="min-w-0 rounded-lg border border-line bg-white p-3 shadow-panel" key={status}>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-ink">{status}</h2>
                  <span className="rounded-full bg-mist px-2 py-0.5 text-xs font-semibold text-slate-600">
                    {issues.filter((issue) => issue.status === status).length}
                  </span>
                </div>
                <div className="space-y-3">
                  {issues
                    .filter((issue) => issue.status === status)
                    .map((issue) => (
                      <IssueCard
                        canUpdate={canUpdateIssue}
                        issue={issue}
                        key={issue.id}
                        onStatusChange={updateStatus}
                      />
                    ))}
                </div>
              </div>
            ))}
          </section>

          <section className="rounded-lg border border-line bg-white p-4 shadow-panel">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-ink">Create issue</h2>
                  <p className="text-sm text-slate-500">
                  Requires <code>issue:create</code>; the API checks the ThunderID token again.
                </p>
              </div>
              {!canCreateIssue && <Lock className="text-coral" size={20} />}
            </div>
            <form action={createIssue} className="grid gap-3 lg:grid-cols-[1fr_1fr_150px_150px_auto]">
              <input
                className="rounded-md border border-line px-3 py-2 text-sm"
                disabled={!canCreateIssue}
                name="title"
                placeholder="Issue title"
                required
              />
              <input
                className="rounded-md border border-line px-3 py-2 text-sm"
                disabled={!canCreateIssue}
                name="description"
                placeholder="Short description"
                required
              />
              <select className="rounded-md border border-line px-3 py-2 text-sm" disabled={!canCreateIssue} name="priority">
                <option>Medium</option>
                <option>High</option>
                <option>Low</option>
              </select>
              <select className="rounded-md border border-line px-3 py-2 text-sm" disabled={!canCreateIssue} name="assigneeId">
                {data.memberships
                  .filter((membership) => membership.organizationId === data.selectedOrganization.id)
                  .map((membership) => (
                    <option key={membership.userId} value={membership.userId}>
                      {membership.userId.replace("user-", "")}
                    </option>
                  ))}
              </select>
              <button
                className="inline-flex items-center justify-center gap-2 rounded-md bg-fern px-4 py-2 text-sm font-semibold text-white disabled:bg-slate-300"
                disabled={!canCreateIssue || isPending}
                type="submit"
              >
                <Plus size={16} />
                Add
              </button>
            </form>
          </section>
        </section>

        <aside className="space-y-5">
          <section className="rounded-lg border border-line bg-white p-4 shadow-panel">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bot className="text-fern" size={20} />
                <h2 className="text-lg font-semibold text-ink">AI assistant</h2>
              </div>
              {!canUseAssistant && <Lock className="text-coral" size={18} />}
            </div>
            <p className="mb-3 text-sm leading-6 text-slate-600">
              Agent identity: <strong>PROJECT-TRACKER-ASSISTANT</strong>. Requires AI Gateway.
            </p>
            <textarea
              className="min-h-28 w-full resize-none rounded-md border border-line px-3 py-2 text-sm"
              disabled={!canUseAssistant}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Summarize blockers or create an issue to document consent copy."
              value={message}
            />
            <button
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-white disabled:bg-slate-300"
              disabled={!canUseAssistant || !message.trim() || isPending}
              onClick={askAssistant}
            >
              {isPending ? <RefreshCw className="animate-spin" size={16} /> : <Send size={16} />}
              Run authorized workflow
            </button>
            <div className="mt-4 rounded-md border border-line bg-mist p-3 text-sm leading-6 text-slate-700">
              {assistantResult}
            </div>
            <div className="mt-3 rounded-md border border-line p-3 text-sm">
              <p className="font-semibold text-ink">Mutation gate</p>
              <p className={canCreateWithAi ? "text-fern" : "text-coral"}>
                {canCreateWithAi
                  ? "This user can let AI create issues."
                  : "This user can read, but AI issue creation will be denied."}
              </p>
            </div>
          </section>

          <section className="rounded-lg border border-line bg-white p-4 shadow-panel">
            <div className="mb-3 flex items-center gap-2">
              <ShieldCheck className="text-fern" size={20} />
              <h2 className="text-lg font-semibold text-ink">Audit log</h2>
            </div>
            <div className="space-y-3">
              {auditEvents.map((event) => (
                <div className="rounded-md border border-line p-3 text-sm" key={event.id}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-ink">{event.action}</span>
                    <span className={event.outcome === "allowed" ? "text-fern" : "text-coral"}>
                      {event.outcome}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-600">{event.actor}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {event.permissions.map(displayPermission).join(", ")}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}

async function readJsonResponse(response: Response) {
  const text = await response.text();

  if (!text) {
    return {
      error: response.ok
        ? "No assistant response."
        : `Request failed with HTTP ${response.status}. Check the Next.js server logs.`
    };
  }

  try {
    return JSON.parse(text);
  } catch {
    return {
      error: response.ok
        ? "The server returned a non-JSON response."
        : `Request failed with HTTP ${response.status}: ${text.slice(0, 180)}`
    };
  }
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-line bg-mist px-3 py-2">
      <p className="text-xs font-semibold uppercase tracking-normal text-slate-500">{label}</p>
      <p className="mt-1 text-lg font-semibold text-ink">{value}</p>
    </div>
  );
}

function PermissionPanel({ permissions }: { permissions: Permission[] }) {
  const granted = new Set(permissions);
  return (
    <section className="rounded-lg border border-line bg-white p-4 shadow-panel">
      <div className="mb-3 flex items-center gap-2">
        <KeyRound className="text-fern" size={20} />
        <h2 className="text-lg font-semibold text-ink">ThunderID scopes in this tenant</h2>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {PROJECT_TRACKER_PERMISSIONS.map((permission) => {
          const isGranted = granted.has(permission);
          return (
            <div className="flex items-start gap-2 rounded-md border border-line p-3 text-sm" key={permission}>
              {isGranted ? (
                <CheckCircle2 className="mt-0.5 shrink-0 text-fern" size={17} />
              ) : (
                <Circle className="mt-0.5 shrink-0 text-slate-300" size={17} />
              )}
              <div>
                <p className="font-semibold text-ink">{displayPermission(permission)}</p>
                <p className="text-slate-500">{permissionDescriptions[permission]}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function IssueCard({
  canUpdate,
  issue,
  onStatusChange
}: {
  canUpdate: boolean;
  issue: Issue;
  onStatusChange: (issueId: string, status: IssueStatus) => void;
}) {
  return (
    <article className="rounded-md border border-line bg-[#fbfdff] p-3 text-sm">
      <div className="flex items-start justify-between gap-2">
        <span className="rounded bg-mist px-1.5 py-0.5 text-xs font-semibold text-slate-600">{issue.key}</span>
        <span className="text-xs font-semibold text-coral">{issue.priority}</span>
      </div>
      <h3 className="mt-2 font-semibold leading-5 text-ink">{issue.title}</h3>
      <p className="mt-2 leading-5 text-slate-600">{issue.description}</p>
      <select
        className="mt-3 w-full rounded-md border border-line px-2 py-1.5 text-sm"
        disabled={!canUpdate}
        onChange={(event) => onStatusChange(issue.id, event.target.value as IssueStatus)}
        value={issue.status}
      >
        {statuses.map((status) => (
          <option key={status}>{status}</option>
        ))}
      </select>
    </article>
  );
}
