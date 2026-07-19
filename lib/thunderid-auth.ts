import { thunderid } from "@thunderid/nextjs/server";
import { PROJECT_TRACKER_PERMISSIONS } from "./permissions";
import { demoUsers } from "./seed";
import { findThunderIDLocalIdentity, getThunderIDLocalMembership } from "./thunderid-local";
import type { DemoUser, Permission } from "./types";

type ThunderIDJwtClaims = {
  sub?: string;
  email?: string;
  username?: string;
  preferred_username?: string;
  name?: string;
  given_name?: string;
  family_name?: string;
  scope?: string;
  scp?: string[] | string;
  permissions?: string[] | string;
  groups?: string[] | string;
  authorization_details?: Array<{ permissions?: string[]; actions?: string[] }>;
  [claim: string]: unknown;
};

export type AuthenticatedViewer = {
  accessToken: string;
  claims: ThunderIDJwtClaims;
  permissions: Permission[];
  user: DemoUser;
};

export async function getAuthenticatedViewer(): Promise<AuthenticatedViewer> {
  const client = await thunderid();
  const sessionId = await client.getSessionId();

  if (!sessionId) {
    throw new Error("ThunderID session required.");
  }

  const accessToken = await client.getAccessToken(sessionId);
  const claims = decodeJwtPayload(accessToken);
  const permissions = extractPermissions(claims);
  const localUser = resolveDemoUser(claims);

  return {
    accessToken,
    claims,
    permissions,
    user: {
      ...localUser,
      subject: claims.sub
    }
  };
}

export function hasPermission(granted: Permission[], permission: Permission) {
  return granted.includes(permission);
}

export function requirePermissions(granted: Permission[], requiredPermissions: Permission[]) {
  const missing = requiredPermissions.filter((permission) => !granted.includes(permission));

  return {
    allowed: missing.length === 0,
    missing,
    grantedPermissions: granted
  };
}

function decodeJwtPayload(token: string): ThunderIDJwtClaims {
  const [, payload] = token.split(".");
  if (!payload) {
    return {};
  }

  const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
  return JSON.parse(Buffer.from(padded, "base64").toString("utf8")) as ThunderIDJwtClaims;
}

function resolveDemoUser(claims: ThunderIDJwtClaims): DemoUser {
  const identifiers = [
    claims.email,
    claims.username,
    claims.preferred_username,
    typeof claims.sub === "string" ? claims.sub : undefined
  ]
    .filter(Boolean)
    .map((value) => String(value).toLowerCase());
  const localThunderIDIdentity = findThunderIDLocalIdentity(identifiers);

  if (localThunderIDIdentity) {
    identifiers.push(
      ...[
        localThunderIDIdentity.entityId,
        localThunderIDIdentity.email,
        localThunderIDIdentity.sub,
        localThunderIDIdentity.username
      ]
        .filter(Boolean)
        .map((value) => String(value).toLowerCase())
    );
  }

  const matched = demoUsers.find((user) =>
    identifiers.some(
      (identifier) =>
        identifier === user.email.toLowerCase() ||
        identifier === user.thunderIdUsername.toLowerCase()
    )
  );

  if (matched) {
    return matched;
  }

  return {
    id: claims.sub ?? "unknown-thunderid-user",
    name:
      claims.name ??
      [claims.given_name, claims.family_name].filter(Boolean).join(" ") ??
      claims.preferred_username ??
      claims.email ??
      "ThunderID user",
    email: claims.email ?? "unknown@example.com",
    thunderIdUsername: claims.preferred_username ?? claims.username ?? claims.sub ?? "unknown"
  };
}

function extractPermissions(claims: ThunderIDJwtClaims): Permission[] {
  const candidates = new Set<string>();
  const groupClaims = new Set<string>();
  const identityClaims = [
    claims.email,
    claims.username,
    claims.preferred_username,
    typeof claims.sub === "string" ? claims.sub : undefined
  ].filter(Boolean).map((value) => String(value));

  collectClaimValues(candidates, claims.scope);
  collectClaimValues(candidates, claims.scp);
  collectClaimValues(candidates, claims.permissions);
  collectClaimValues(candidates, claims.groups);
  collectClaimValues(groupClaims, claims.groups);
  getThunderIDLocalMembership(identityClaims).groups.forEach((group) => groupClaims.add(group));

  for (const detail of claims.authorization_details ?? []) {
    collectClaimValues(candidates, detail.permissions);
    collectClaimValues(candidates, detail.actions);
  }

  for (const group of groupClaims) {
    for (const permission of permissionsForThunderIDGroup(group)) {
      candidates.add(permission);
    }
  }

  return PROJECT_TRACKER_PERMISSIONS.filter((permission) => candidates.has(permission));
}

function permissionsForThunderIDGroup(group: string): Permission[] {
  switch (group.toLowerCase()) {
    case "project tracker owners":
    case "project-tracker-owners":
    case "01910000-0000-7000-8000-000000000101":
      return PROJECT_TRACKER_PERMISSIONS;
    case "project tracker managers":
    case "project-tracker-managers":
    case "01910000-0000-7000-8000-000000000102":
      return [
        "org:read",
        "project:read",
        "issue:read",
        "issue:create",
        "issue:update",
        "ai-assistant:use",
        "ai-issue:summarize",
        "ai-issue:create"
      ];
    case "project tracker viewers":
    case "project-tracker-viewers":
    case "01910000-0000-7000-8000-000000000103":
      return [
        "org:read",
        "project:read",
        "issue:read"
      ];
    default:
      return [];
  }
}

function collectClaimValues(target: Set<string>, value: unknown) {
  if (!value) {
    return;
  }

  if (typeof value === "string") {
    value
      .split(/[,\s]+/)
      .map((part) => part.trim())
      .filter(Boolean)
      .forEach((part) => target.add(part));
    return;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      collectClaimValues(target, item);
    }
  }
}
