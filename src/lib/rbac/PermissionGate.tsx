"use client";

import { useSession } from "next-auth/react";
import type { Permission, Role } from "@/types";
import { hasPermission } from ".";

interface PermissionGateProps {
  permission: Permission;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function PermissionGate({
  permission,
  children,
  fallback = null,
}: PermissionGateProps) {
  const { data: session } = useSession();
  const role = (session?.user?.role ?? "viewer") as Role;

  if (!hasPermission(role, permission)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
