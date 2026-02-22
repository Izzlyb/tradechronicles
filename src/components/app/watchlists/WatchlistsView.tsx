"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Plus, Trash2, Bell, BellOff, Loader2, TrendingUp, TrendingDown } from "lucide-react";
import type { WatchlistSymbol } from "@/types";

interface WatchlistWithSymbols {
  id: string;
  name: string;
  symbols: WatchlistSymbol[];
}

interface Alert {
  id: string;
  symbol: string;
  condition: string;
  targetPrice: string;
  isActive: boolean;
}

const watchlistSchema = z.object({ name: z.string().min(1, "Name required") });
const alertSchema = z.object({
  symbol: z.string().min(1, "Symbol required"),
  condition: z.enum(["above", "below"]),
  targetPrice: z.string().min(1, "Price required"),
});

// Fetches live quote for a single symbol
function SymbolPriceCell({ symbol }: { symbol: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ["quote", symbol],
    queryFn: () => fetch(`/api/market/quote/${symbol}`).then((r) => r.json()),
    staleTime: 60_000,
    retry: false,
  });

  if (isLoading) {
    return <span className="text-xs text-muted-foreground">—</span>;
  }

  const price: number | undefined = data?.regularMarketPrice;
  const pct: number | undefined = data?.regularMarketChangePercent;

  if (price == null) {
    return <span className="text-xs text-muted-foreground">—</span>;
  }

  const isUp = pct != null ? pct >= 0 : true;

  return (
    <span className={`text-xs font-medium flex items-center gap-1 ${isUp ? "text-green-600 dark:text-green-400" : "text-red-500"}`}>
      ${price.toFixed(2)}
      {pct != null && (
        <>
          {isUp ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
          {pct >= 0 ? "+" : ""}
          {pct.toFixed(2)}%
        </>
      )}
    </span>
  );
}

function AddSymbolDialog({
  watchlistId,
  onAdded,
}: {
  watchlistId: string;
  onAdded: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [symbol, setSymbol] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleAdd() {
    const sym = symbol.trim().toUpperCase();
    if (!sym) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/watchlists/${watchlistId}/symbols`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ symbol: sym }),
      });
      if (!res.ok) throw new Error();
      toast.success(`${sym} added to watchlist`);
      setOpen(false);
      setSymbol("");
      onAdded();
    } catch {
      toast.error("Failed to add symbol");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="h-7 text-xs">
          <Plus className="h-3.5 w-3.5 mr-1" />
          Add Symbol
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Symbol to Watchlist</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          <div className="space-y-2">
            <label className="text-sm font-medium">Ticker Symbol</label>
            <Input
              placeholder="AAPL"
              value={symbol}
              onChange={(e) => setSymbol(e.target.value.toUpperCase())}
              onKeyDown={(e) => e.key === "Enter" && handleAdd()}
              autoFocus
            />
          </div>
          <Button onClick={handleAdd} disabled={loading || !symbol.trim()} className="w-full">
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Add
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function WatchlistsView({
  watchlists,
  alerts,
}: {
  watchlists: WatchlistWithSymbols[];
  alerts: Alert[];
}) {
  const router = useRouter();
  const [wlOpen, setWlOpen] = useState(false);
  const [alertOpen, setAlertOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const wlForm = useForm({ resolver: zodResolver(watchlistSchema), defaultValues: { name: "" } });
  const alertForm = useForm({
    resolver: zodResolver(alertSchema),
    defaultValues: { symbol: "", condition: "above" as const, targetPrice: "" },
  });

  async function createWatchlist(values: { name: string }) {
    setLoading(true);
    try {
      const res = await fetch("/api/watchlists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!res.ok) throw new Error();
      toast.success("Watchlist created");
      setWlOpen(false);
      wlForm.reset();
      router.refresh();
    } catch {
      toast.error("Failed to create watchlist");
    } finally {
      setLoading(false);
    }
  }

  async function createAlert(values: { symbol: string; condition: "above" | "below"; targetPrice: string }) {
    setLoading(true);
    try {
      const res = await fetch("/api/watchlists/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, targetPrice: parseFloat(values.targetPrice) }),
      });
      if (!res.ok) throw new Error();
      toast.success("Alert created");
      setAlertOpen(false);
      alertForm.reset();
      router.refresh();
    } catch {
      toast.error("Failed to create alert");
    } finally {
      setLoading(false);
    }
  }

  async function deleteAlert(id: string) {
    try {
      await fetch(`/api/watchlists/alerts/${id}`, { method: "DELETE" });
      toast.success("Alert deleted");
      router.refresh();
    } catch {
      toast.error("Failed to delete alert");
    }
  }

  async function removeSymbol(watchlistId: string, symbolId: string) {
    try {
      await fetch(`/api/watchlists/${watchlistId}/symbols/${symbolId}`, { method: "DELETE" });
      toast.success("Symbol removed");
      router.refresh();
    } catch {
      toast.error("Failed to remove symbol");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex gap-3">
        <Dialog open={wlOpen} onOpenChange={setWlOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              New Watchlist
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Watchlist</DialogTitle>
            </DialogHeader>
            <Form {...wlForm}>
              <form onSubmit={wlForm.handleSubmit(createWatchlist)} className="space-y-4">
                <FormField
                  control={wlForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input placeholder="My Watchlist" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" disabled={loading}>Create</Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        <Dialog open={alertOpen} onOpenChange={setAlertOpen}>
          <DialogTrigger asChild>
            <Button variant="outline">
              <Bell className="mr-2 h-4 w-4" />
              New Alert
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Price Alert</DialogTitle>
            </DialogHeader>
            <Form {...alertForm}>
              <form onSubmit={alertForm.handleSubmit(createAlert)} className="space-y-4">
                <FormField control={alertForm.control} name="symbol" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Symbol</FormLabel>
                    <FormControl><Input placeholder="AAPL" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={alertForm.control} name="condition" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Condition</FormLabel>
                      <FormControl>
                        <select {...field} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                          <option value="above">Above</option>
                          <option value="below">Below</option>
                        </select>
                      </FormControl>
                    </FormItem>
                  )} />
                  <FormField control={alertForm.control} name="targetPrice" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Target Price</FormLabel>
                      <FormControl><Input type="number" step="any" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                <Button type="submit" disabled={loading}>Create Alert</Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {watchlists.length === 0 ? (
          <Card className="col-span-full">
            <CardContent className="py-12 text-center text-muted-foreground text-sm">
              No watchlists yet. Create one to start tracking symbols.
            </CardContent>
          </Card>
        ) : (
          watchlists.map((wl) => (
            <Card key={wl.id} className="flex flex-col">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">{wl.name}</CardTitle>
              </CardHeader>
              <CardContent className="flex-1 px-3 pb-0">
                {wl.symbols.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-2">No symbols added yet.</p>
                ) : (
                  <div className="space-y-1">
                    {wl.symbols.map((sym) => (
                      <div
                        key={sym.id}
                        className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-muted/50 group"
                      >
                        <Badge variant="outline" className="text-xs font-mono shrink-0 w-16 justify-center">
                          {sym.symbol}
                        </Badge>
                        <div className="flex-1 min-w-0">
                          {sym.companyName && (
                            <p className="text-xs truncate text-foreground">{sym.companyName}</p>
                          )}
                          {(sym.sector || sym.industry) && (
                            <p className="text-[10px] text-muted-foreground truncate">
                              {[sym.sector, sym.industry].filter(Boolean).join(" · ")}
                            </p>
                          )}
                        </div>
                        <SymbolPriceCell symbol={sym.symbol} />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 opacity-0 group-hover:opacity-100 shrink-0"
                          onClick={() => removeSymbol(wl.id, sym.id)}
                          aria-label={`Remove ${sym.symbol}`}
                        >
                          <Trash2 className="h-3 w-3 text-muted-foreground" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
              <CardFooter className="pt-2 pb-3 px-3">
                <AddSymbolDialog watchlistId={wl.id} onAdded={() => router.refresh()} />
              </CardFooter>
            </Card>
          ))
        )}
      </div>

      {alerts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Price Alerts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {alerts.map((alert) => (
                <div
                  key={alert.id}
                  className="flex items-center justify-between rounded-md border border-border px-3 py-2"
                >
                  <div className="flex items-center gap-3">
                    {alert.isActive ? (
                      <Bell className="h-4 w-4 text-primary" />
                    ) : (
                      <BellOff className="h-4 w-4 text-muted-foreground" />
                    )}
                    <span className="font-medium text-sm">{alert.symbol}</span>
                    <Badge variant="outline" className="text-xs">
                      {alert.condition} ${parseFloat(alert.targetPrice).toFixed(2)}
                    </Badge>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => deleteAlert(alert.id)}
                    aria-label="Delete alert"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
