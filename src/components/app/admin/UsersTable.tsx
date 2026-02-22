"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/components/app/shared/DataTable";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { formatDate } from "@/lib/utils/formatters";

interface User {
  id: string;
  email: string;
  name?: string | null;
  role: string;
  createdAt: Date;
}

function RoleSelector({ user }: { user: User }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function updateRole(role: string) {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, role }),
      });
      if (!res.ok) throw new Error();
      toast.success(`Role updated to ${role}`);
      router.refresh();
    } catch {
      toast.error("Failed to update role");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Select defaultValue={user.role} onValueChange={updateRole} disabled={loading}>
      <SelectTrigger className="w-28 h-7 text-xs" aria-label="User role">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="admin">Admin</SelectItem>
        <SelectItem value="user">User</SelectItem>
        <SelectItem value="viewer">Viewer</SelectItem>
      </SelectContent>
    </Select>
  );
}

const columns: ColumnDef<User>[] = [
  {
    accessorKey: "name",
    header: "Name",
    cell: ({ row }) => row.getValue("name") ?? <span className="text-muted-foreground">—</span>,
  },
  {
    accessorKey: "email",
    header: "Email",
  },
  {
    accessorKey: "role",
    header: "Role",
    cell: ({ row }) => <RoleSelector user={row.original} />,
  },
  {
    accessorKey: "createdAt",
    header: "Joined",
    cell: ({ row }) => formatDate(row.getValue("createdAt")),
  },
];

export function UsersTable({ data }: { data: User[] }) {
  return (
    <DataTable
      columns={columns}
      data={data}
      searchKey="email"
      searchPlaceholder="Filter by email..."
    />
  );
}
