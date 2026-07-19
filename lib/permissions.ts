import type { Permission } from "./types";

export const PROJECT_TRACKER_PERMISSIONS: Permission[] = [
  "org:read",
  "project:read",
  "project:create",
  "issue:read",
  "issue:create",
  "issue:update",
  "ai-assistant:use",
  "ai-issue:summarize",
  "ai-issue:create"
];

export function displayPermission(permission: Permission) {
  return permission;
}
