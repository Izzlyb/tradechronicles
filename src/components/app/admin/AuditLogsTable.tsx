"use client";

import { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/components/app/shared/DataTable";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils/formatters";

interface AuditLog {
  id: string;
  userId?: string | null;
  action: string;
  entity: string;
  entityId: string;
  ip?: string | null;
  createdAt: Date;
}

const ACTION_VARIANTS: Record<string, "default" | "secondary" | "destructive"> = {
  CREATE: "default",
  UPDATE: "secondary",
  DELETE: "destructive",
};

const columns: ColumnDef<AuditLog>[] = [
  {
    accessorKey: "action",
    header: "Action",
    cell: ({ row }) => {
      const action = row.getValue("action") as string;
      return (
        <Badge variant={ACTION_VARIANTS[action] ?? "secondary"}>
          {action}
        </Badge>
      );
    },
  },
  {
    accessorKey: "entity",
    header: "Entity",
    cell: ({ row }) => (
      <span className="capitalize">{row.getValue("entity")}</span>
    ),
  },
  {
    accessorKey: "entityId",
    header: "Entity ID",
    cell: ({ row }) => (
      <span className="font-mono text-xs">
        {(row.getValue("entityId") as string).slice(0, 8)}...
      </span>
    ),
  },
  {
    accessorKey: "userId",
    header: "User ID",
    cell: ({ row }) => {
      const val = row.getValue("userId") as string | null;
      return val ? (
        <span className="font-mono text-xs">{val.slice(0, 8)}...</span>
      ) : (
        <span className="text-muted-foreground">—</span>
      );
    },
  },
  {
    accessorKey: "ip",
    header: "IP",
    cell: ({ row }) =>
      row.getValue("ip") ?? (
        <span className="text-muted-foreground">—</span>
      ),
  },
  {
    accessorKey: "createdAt",
    header: "Timestamp",
    cell: ({ row }) => formatDateTime(row.getValue("createdAt")),
  },
];

export function AuditLogsTable({ data }: { data: AuditLog[] }) {
  return (
    <DataTable
      columns={columns}
      data={data}
      searchKey="entity"
      searchPlaceholder="Filter by entity..."
    />
  );
}
