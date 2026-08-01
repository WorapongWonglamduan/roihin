import type { Session } from "next-auth";
import type { Permission } from "@/constants/permissions";

export function hasPermission(session: Session | null, permission: Permission): boolean {
  if (session?.user?.principal !== "staff") return false;
  return Boolean(session.user.permissions?.includes(permission));
}

export class ForbiddenError extends Error {
  constructor(permission: Permission) {
    super(`Forbidden: missing permission "${permission}"`);
  }
}

export function requirePermission(session: Session | null, permission: Permission): void {
  if (!hasPermission(session, permission)) {
    throw new ForbiddenError(permission);
  }
}
