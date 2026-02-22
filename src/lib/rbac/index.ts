import type { Role, Permission } from "@/types";

export const PERMISSIONS: Record<Permission, Role[]> = {
  "trades:read": ["admin", "user", "viewer"],
  "trades:write": ["admin", "user"],
  "portfolio:read": ["admin", "user", "viewer"],
  "portfolio:write": ["admin", "user"],
  "analytics:read": ["admin", "user", "viewer"],
  "watchlists:read": ["admin", "user", "viewer"],
  "watchlists:write": ["admin", "user"],
  "admin:panel": ["admin"],
  "users:manage": ["admin"],
};

export function hasPermission(role: Role, permission: Permission): boolean {
  return PERMISSIONS[permission]?.includes(role) ?? false;
}

export function requirePermission(role: Role, permission: Permission): void {
  if (!hasPermission(role, permission)) {
    throw new Error(`Insufficient permissions: requires ${permission}`);
  }
}
