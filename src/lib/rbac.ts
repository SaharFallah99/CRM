import type { Role } from "./constants";

export type Permission =
  | "dashboard:view"
  | "customers:view"
  | "customers:create"
  | "customers:edit"
  | "customers:delete"
  | "customers:assign"
  | "leads:view"
  | "leads:create"
  | "leads:edit"
  | "leads:delete"
  | "leads:assign"
  | "leads:convert"
  | "tasks:view"
  | "tasks:create"
  | "tasks:edit"
  | "tasks:delete"
  | "tasks:assign"
  | "pipeline:view"
  | "campaigns:view"
  | "campaigns:create"
  | "campaigns:send"
  | "users:view"
  | "users:manage"
  | "users:delete"
  | "reports:view";

const AGENT: Permission[] = [
  "customers:view",
  "customers:create",
  "customers:edit",
  "leads:view",
  "leads:create",
  "leads:edit",
  "leads:convert",
  "tasks:view",
  "tasks:create",
  "tasks:edit",
  "tasks:delete",
  "pipeline:view",
];

const MANAGER: Permission[] = [
  "dashboard:view",
  "customers:view",
  "customers:create",
  "customers:edit",
  "customers:delete",
  "customers:assign",
  "leads:view",
  "leads:create",
  "leads:edit",
  "leads:delete",
  "leads:assign",
  "leads:convert",
  "tasks:view",
  "tasks:create",
  "tasks:edit",
  "tasks:delete",
  "tasks:assign",
  "pipeline:view",
  "campaigns:view",
  "campaigns:create",
  "campaigns:send",
  "users:view",
  "users:manage",
  "reports:view",
];

const ADMIN: Permission[] = [...MANAGER, "users:delete"];

const MATRIX: Record<Role, Permission[]> = {
  ADMIN,
  SALES_MANAGER: MANAGER,
  SALES_AGENT: AGENT,
};

export function can(role: string, permission: Permission): boolean {
  return (MATRIX[role as Role] ?? []).includes(permission);
}

export function permissionsOf(role: string): Permission[] {
  return MATRIX[role as Role] ?? [];
}

/** Agents only ever see records assigned to themselves. */
export function isScoped(role: string): boolean {
  return role === "SALES_AGENT";
}

export function scopeWhere(user: { id: string; role: string }, field = "ownerId"): Record<string, string> {
  return isScoped(user.role) ? { [field]: user.id } : {};
}

/** Admins manage everyone; sales managers manage agents only; agents manage nobody. */
export function canManageUser(actorRole: string, targetRole: string): boolean {
  if (actorRole === "ADMIN") return true;
  if (actorRole === "SALES_MANAGER") return targetRole === "SALES_AGENT";
  return false;
}

export function assignableRoles(actorRole: string): Role[] {
  if (actorRole === "ADMIN") return ["ADMIN", "SALES_MANAGER", "SALES_AGENT"];
  if (actorRole === "SALES_MANAGER") return ["SALES_AGENT"];
  return [];
}
