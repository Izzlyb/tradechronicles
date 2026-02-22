"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { TradeForm } from "./TradeForm";
import { formatCurrency, formatDateTime } from "@/lib/utils/formatters";
import { Pencil, Trash2, Loader2 } from "lucide-react";

interface Trade {
  id: string;
  symbol: string;
  side: string;
  entryPrice: string;
  exitPrice?: string | null;
  size: string;
  pnl?: string | null;
  notes?: string | null;
  tags: string[] | null;
  openedAt: Date;
  closedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export function TradeDetail({ trade }: { trade: Trade }) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const pnlNum = parseFloat(trade.pnl ?? "0");

  async function handleDelete() {
    setDeleting(true);
    try {
      const res = await fetch(`/api/trades/${trade.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      toast.success("Trade deleted");
      router.push("/trades");
    } catch {
      toast.error("Failed to delete trade");
    } finally {
      setDeleting(false);
      setDeleteOpen(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base">Trade Details</CardTitle>
          <div className="flex gap-2">
            <Dialog open={editOpen} onOpenChange={setEditOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <Pencil className="mr-2 h-3.5 w-3.5" />
                  Edit
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Edit Trade</DialogTitle>
                </DialogHeader>
                <TradeForm
                  tradeId={trade.id}
                  defaultValues={{
                    symbol: trade.symbol,
                    side: trade.side as "long" | "short",
                    entryPrice: trade.entryPrice,
                    exitPrice: trade.exitPrice ?? undefined,
                    size: trade.size,
                    openedAt: trade.openedAt.toISOString().slice(0, 16),
                    closedAt: trade.closedAt
                      ? trade.closedAt.toISOString().slice(0, 16)
                      : "",
                    notes: trade.notes ?? "",
                  }}
                  onSuccess={() => setEditOpen(false)}
                />
              </DialogContent>
            </Dialog>

            <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
              <DialogTrigger asChild>
                <Button variant="destructive" size="sm">
                  <Trash2 className="mr-2 h-3.5 w-3.5" />
                  Delete
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Delete Trade</DialogTitle>
                </DialogHeader>
                <p className="text-sm text-muted-foreground">
                  Are you sure you want to delete this trade? This action cannot
                  be undone.
                </p>
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => setDeleteOpen(false)}
                    disabled={deleting}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={handleDelete}
                    disabled={deleting}
                  >
                    {deleting && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    Delete
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div>
              <p className="text-xs text-muted-foreground">Symbol</p>
              <p className="font-medium">{trade.symbol}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Side</p>
              <Badge variant={trade.side === "long" ? "default" : "secondary"}>
                {trade.side.toUpperCase()}
              </Badge>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Status</p>
              <Badge variant={trade.closedAt ? "outline" : "secondary"}>
                {trade.closedAt ? "Closed" : "Open"}
              </Badge>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Entry Price</p>
              <p className="font-medium">{formatCurrency(trade.entryPrice)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Exit Price</p>
              <p className="font-medium">
                {trade.exitPrice ? formatCurrency(trade.exitPrice) : "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Size</p>
              <p className="font-medium">{trade.size}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">P&L</p>
              <p
                className={`font-semibold ${
                  pnlNum >= 0
                    ? "text-green-600 dark:text-green-400"
                    : "text-red-600 dark:text-red-400"
                }`}
              >
                {trade.pnl ? formatCurrency(trade.pnl) : "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Opened At</p>
              <p className="font-medium">{formatDateTime(trade.openedAt)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Closed At</p>
              <p className="font-medium">
                {trade.closedAt ? formatDateTime(trade.closedAt) : "—"}
              </p>
            </div>
          </div>

          {trade.notes && (
            <>
              <Separator />
              <div>
                <p className="text-xs text-muted-foreground mb-1">Notes</p>
                <p className="text-sm whitespace-pre-wrap">{trade.notes}</p>
              </div>
            </>
          )}

          {trade.tags && trade.tags.length > 0 && (
            <>
              <Separator />
              <div>
                <p className="text-xs text-muted-foreground mb-2">Tags</p>
                <div className="flex flex-wrap gap-1">
                  {trade.tags.map((tag) => (
                    <Badge key={tag} variant="outline" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
