"use client";

import { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/components/app/shared/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/utils/formatters";
import { ArrowUpDown, ExternalLink } from "lucide-react";
import Link from "next/link";

interface Trade {
  id: string;
  symbol: string;
  side: string;
  entryPrice: string;
  exitPrice?: string | null;
  size: string;
  pnl?: string | null;
  openedAt: Date;
  closedAt?: Date | null;
  notes?: string | null;
  tags: string[] | null;
}

const columns: ColumnDef<Trade>[] = [
  {
    accessorKey: "symbol",
    header: ({ column }) => (
      <Button
        variant="ghost"
        className="-ml-4"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Symbol
        <ArrowUpDown className="ml-2 h-3 w-3" />
      </Button>
    ),
    cell: ({ row }) => (
      <div className="font-medium">{row.getValue("symbol")}</div>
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
    accessorKey: "entryPrice",
    header: "Entry Price",
    cell: ({ row }) => formatCurrency(row.getValue("entryPrice")),
  },
  {
    accessorKey: "exitPrice",
    header: "Exit Price",
    cell: ({ row }) => {
      const val = row.getValue("exitPrice");
      return val ? formatCurrency(val as string) : <span className="text-muted-foreground">Open</span>;
    },
  },
  {
    accessorKey: "size",
    header: "Size",
    cell: ({ row }) => row.getValue("size"),
  },
  {
    accessorKey: "pnl",
    header: ({ column }) => (
      <Button
        variant="ghost"
        className="-ml-4"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        P&L
        <ArrowUpDown className="ml-2 h-3 w-3" />
      </Button>
    ),
    cell: ({ row }) => {
      const pnl = row.getValue("pnl") as string | null;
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
  {
    accessorKey: "openedAt",
    header: ({ column }) => (
      <Button
        variant="ghost"
        className="-ml-4"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Opened
        <ArrowUpDown className="ml-2 h-3 w-3" />
      </Button>
    ),
    cell: ({ row }) => formatDate(row.getValue("openedAt")),
  },
  {
    id: "actions",
    cell: ({ row }) => (
      <Button variant="ghost" size="icon" asChild>
        <Link href={`/trades/${row.original.id}`} aria-label="View trade">
          <ExternalLink className="h-4 w-4" />
        </Link>
      </Button>
    ),
  },
];

interface TradesTableProps {
  data: Trade[];
}

export function TradesTable({ data }: TradesTableProps) {
  return (
    <DataTable
      columns={columns}
      data={data}
      searchKey="symbol"
      searchPlaceholder="Filter by symbol..."
    />
  );
}
