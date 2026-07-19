import { execFileSync } from "node:child_process";
import path from "node:path";

type ThunderIDEntityRow = {
  ID: string;
  ATTRIBUTES: string | null;
};

type ThunderIDGroupRow = {
  ID: string;
  NAME: string;
};

type ThunderIDGroupMemberRow = {
  GROUP_ID: string;
  MEMBER_ID: string;
};

export type ThunderIDLocalMembership = {
  entityId?: string;
  groups: string[];
};

export type ThunderIDLocalIdentity = {
  entityId: string;
  email?: string;
  sub?: string;
  username?: string;
};

const entityDbPath =
  process.env.THUNDERID_ENTITY_DB_PATH ??
  path.join(process.cwd(), "thunderid/v1.0.0-alpha/database/entitydb.db");

export function getThunderIDLocalMembership(identifiers: string[]): ThunderIDLocalMembership {
  const identity = findThunderIDLocalIdentity(identifiers);
  if (!identity) {
    return { groups: [] };
  }

  const groupMembers = readSqliteJson<ThunderIDGroupMemberRow>(
    "select GROUP_ID, MEMBER_ID from GROUP_MEMBER_REFERENCE;"
  );
  const groups = readSqliteJson<ThunderIDGroupRow>('select ID, NAME from "GROUP";');
  const groupNamesById = new Map(groups.map((group) => [group.ID, group.NAME]));

  return {
    entityId: identity.entityId,
    groups: groupMembers
      .filter((membership) => membership.MEMBER_ID === identity.entityId)
      .flatMap((membership) => [
        membership.GROUP_ID,
        groupNamesById.get(membership.GROUP_ID) ?? membership.GROUP_ID
      ])
  };
}

export function findThunderIDLocalIdentity(
  identifiers: Array<string | undefined>
): ThunderIDLocalIdentity | undefined {
  const normalizedIdentifiers = identifiers
    .filter(Boolean)
    .map((identifier) => String(identifier).toLowerCase());

  if (normalizedIdentifiers.length === 0) {
    return undefined;
  }

  const entities = readSqliteJson<ThunderIDEntityRow>(
    'select ID, ATTRIBUTES from ENTITY where CATEGORY = "user";'
  );

  for (const entity of entities) {
    const attributes = parseAttributes(entity.ATTRIBUTES);
    const candidates = [entity.ID, attributes.email, attributes.sub, attributes.username]
      .filter(Boolean)
      .map((candidate) => String(candidate).toLowerCase());

    if (normalizedIdentifiers.some((identifier) => candidates.includes(identifier))) {
      return {
        entityId: entity.ID,
        email: attributes.email,
        sub: attributes.sub,
        username: attributes.username
      };
    }
  }

  return undefined;
}

function readSqliteJson<T>(sql: string): T[] {
  try {
    const output = execFileSync("sqlite3", ["-json", entityDbPath, sql], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"]
    });

    return output.trim() ? (JSON.parse(output) as T[]) : [];
  } catch {
    return [];
  }
}

function parseAttributes(attributes: string | null): {
  email?: string;
  sub?: string;
  username?: string;
} {
  if (!attributes) {
    return {};
  }

  try {
    return JSON.parse(attributes) as { email?: string; sub?: string; username?: string };
  } catch {
    return {};
  }
}
