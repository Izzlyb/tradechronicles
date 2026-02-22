"use client";

import { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/components/app/shared/DataTable";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils/formatters";

interface Position {
  id: string;
  symbol: string;
  side: string;
  size: string;
  avgEntryPrice: string;
  currentPrice?: string | null;
  unrealizedPnl?: string | null;
  openedAt: Date;
}

const columns: ColumnDef<Position>[] = [
  {
    accessorKey: "symbol",
    header: "Symbol",
    cell: ({ row }) => (
      <span className="font-medium">{row.getValue("symbol")}</span>
    ),
  },
  {
    accessorKey: "side",
    header: "Side",
    cell: ({ row }) => (
      <Badge variant={row.getValue("side") === "long" ? "default" : "secondary"}>
        {(row.getValue("side") as string).toUpperCase()}
      </Badge>
    ),
  },
  {
    accessorKey: "size",
    header: "Size",
  },
  {
    accessorKey: "avgEntryPrice",
    header: "Avg Entry",
    cell: ({ row }) => formatCurrency(row.getValue("avgEntryPrice")),
  },
  {
    accessorKey: "currentPrice",
    header: "Current Price",
    cell: ({ row }) => {
      const val = row.getValue("currentPrice");
      return val ? formatCurrency(val as string) : <span className="text-muted-foreground">—</span>;
    },
  },
  {
    accessorKey: "unrealizedPnl",
    header: "Unrealized P&L",
    cell: ({ row }) => {
      const pnl = row.getValue("unrealizedPnl") as string | null;
      if (!pnl) return <span className="text-muted-foreground">—</span>;
      const num = parseFloat(pnl);
      return (
        <span
          className={
            num >= 0
              ? "text-green-600 dark:text-green-400 font-medium"
              : "text-red-600 dark:text-red-400 font-medium"
          }
        >
          {formatCurrency(pnl)}
        </span>
      );
    },
  },
];

export function PositionsTable({ data }: { data: Position[] }) {
  return (
    <DataTable
      columns={columns}
      data={data}
      searchKey="symbol"
      searchPlaceholder="Filter by symbol..."
    />
  );
}
