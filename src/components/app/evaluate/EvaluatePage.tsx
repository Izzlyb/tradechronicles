"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Loader2, ScanSearch } from "lucide-react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CandlestickChart, type OhlcBar } from "./CandlestickChart";
import { TradeSetupPanel, type OptionLeg, type StockFields } from "./TradeSetupPanel";
import { formatDateTime } from "@/lib/utils/formatters";

const DRAFT_KEY = "tc_eval_draft";

interface ChartDataSet {
  short: OhlcBar[];
  medium: OhlcBar[];
  long: OhlcBar[];
}

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().split("T")[0];
}

function toOhlcBars(raw: Record<string, unknown>[]): OhlcBar[] {
  return raw
    .filter((r) => r.open != null && r.high != null && r.low != null && r.close != null)
    .map((r) => ({
      date: r.date as string,
      open: Number(r.open),
      high: Number(r.high),
      low: Number(r.low),
      close: Number(r.close),
      volume: r.volume != null ? Number(r.volume) : undefined,
    }));
}

export default function EvaluatePage() {
  const router = useRouter();

  // Symbol state
  const [inputSymbol, setInputSymbol] = useState("");
  const [activeSymbol, setActiveSymbol] = useState("");
  const [tradeType, setTradeType] = useState<"stock" | "options">("stock");

  // Fetch state
  const [isLoading, setIsLoading] = useState(false);
  const [chartData, setChartData] = useState<ChartDataSet | null>(null);
  const [quotePrice, setQuotePrice] = useState<number | null>(null);

  // Stock fields
  const [stockFields, setStockFields] = useState<StockFields>({
    side: "long",
    entry: "",
    stop: "",
    target: "",
    size: "",
  });

  // Options fields
  const [optionLegs, setOptionLegs] = useState<OptionLeg[]>([]);
  const [optionStrategy, setOptionStrategy] = useState("custom");

  // Notes
  const [notes, setNotes] = useState("");

  // Draft
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);

  // Load draft on mount
  useEffect(() => {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return;
    try {
      const d = JSON.parse(raw);
      if (d.symbol) {
        setInputSymbol(d.symbol);
        setActiveSymbol(d.symbol);
      }
      if (d.tradeType) setTradeType(d.tradeType);
      if (d.stockFields) setStockFields(d.stockFields);
      if (Array.isArray(d.optionLegs) && d.optionLegs.length > 0)
        setOptionLegs(d.optionLegs);
      if (d.notes) setNotes(d.notes);
      if (d.savedAt) setDraftSavedAt(d.savedAt);
    } catch {
      // ignore corrupt draft
    }
  }, []);

  // Auto-save draft (debounced 500ms)
  useEffect(() => {
    const t = setTimeout(() => {
      const now = new Date().toISOString();
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({
          symbol: inputSymbol,
          tradeType,
          stockFields,
          optionLegs,
          notes,
          savedAt: now,
        })
      );
      setDraftSavedAt(now);
    }, 500);
    return () => clearTimeout(t);
  }, [inputSymbol, tradeType, stockFields, optionLegs, notes]);

  function clearDraft() {
    localStorage.removeItem(DRAFT_KEY);
    setInputSymbol("");
    setActiveSymbol("");
    setTradeType("stock");
    setStockFields({ side: "long", entry: "", stop: "", target: "", size: "" });
    setOptionLegs([]);
    setNotes("");
    setChartData(null);
    setQuotePrice(null);
    setDraftSavedAt(null);
  }

  async function handleAnalyze() {
    const sym = inputSymbol.trim().toUpperCase();
    if (!sym) return;

    setIsLoading(true);

    try {
      const [r1, r2, r3, r4] = await Promise.all([
        fetch(`/api/market/historical/${sym}?interval=5m&from=${daysAgo(5)}`),
        fetch(`/api/market/historical/${sym}?interval=1h&from=${daysAgo(30)}`),
        fetch(`/api/market/historical/${sym}?interval=1h&from=${daysAgo(90)}`),
        fetch(`/api/market/quote/${sym}`),
      ]);

      // Check for errors on the chart data endpoints
      if (!r1.ok) {
        const err = await r1.json();
        throw new Error(err.message ?? "Failed to load 5m data");
      }
      if (!r2.ok) {
        const err = await r2.json();
        throw new Error(err.message ?? "Failed to load 1h/30D data");
      }
      if (!r3.ok) {
        const err = await r3.json();
        throw new Error(err.message ?? "Failed to load 1h/90D data");
      }

      const [d1, d2, d3, d4] = await Promise.all([
        r1.json(),
        r2.json(),
        r3.json(),
        r4.json(),
      ]);

      setChartData({
        short: toOhlcBars(d1),
        medium: toOhlcBars(d2),
        long: toOhlcBars(d3),
      });

      setQuotePrice(r4.ok ? (d4.regularMarketPrice ?? null) : null);
      setActiveSymbol(sym);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load market data";
      toast.error(`Could not load ${sym}: ${msg}`);
    } finally {
      setIsLoading(false);
    }
  }

  function handleLogTrade() {
    if (!activeSymbol) return;

    let params: Record<string, string>;

    if (tradeType === "stock") {
      params = {
        symbol: activeSymbol,
        side: stockFields.side,
        entryPrice: stockFields.entry,
        size: stockFields.size,
      };
    } else {
      const totalContracts = optionLegs
        .reduce((a, l) => a + (parseFloat(l.quantity) || 0), 0)
        .toString();
      params = {
        symbol: activeSymbol,
        tradeType: "options",
        size: totalContracts,
      };
    }

    const qs = new URLSearchParams(
      Object.fromEntries(Object.entries(params).filter(([, v]) => v !== ""))
    ).toString();
    router.push(`/trades/new?${qs}`);
  }

  function handleStockFieldChange(field: keyof StockFields, value: string) {
    setStockFields((prev) => ({ ...prev, [field]: value }));
  }

  return (
    <div className="space-y-3">
      {/* Section 1: Symbol bar */}
      <Card>
        <CardContent className="pt-2 pb-1">
          <div className="flex flex-wrap gap-2 items-end">
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground font-medium">Symbol</label>
              <Input
                value={inputSymbol}
                onChange={(e) => setInputSymbol(e.target.value.toUpperCase())}
                onKeyDown={(e) => e.key === "Enter" && handleAnalyze()}
                placeholder="AAPL"
                className="w-28 uppercase"
                aria-label="Symbol to analyze"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-muted-foreground font-medium">
                Instrument
              </label>
              <Select
                value={tradeType}
                onValueChange={(v) => setTradeType(v as "stock" | "options")}
              >
                <SelectTrigger className="w-32" aria-label="Select instrument type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="stock">Stock</SelectItem>
                  <SelectItem value="options">Options</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button onClick={handleAnalyze} disabled={isLoading || !inputSymbol.trim()}>
              {isLoading && <Loader2 className="animate-spin mr-2 h-4 w-4" />}
              Analyze
            </Button>

            {quotePrice != null && activeSymbol && (
              <Badge variant="outline" className="text-sm font-medium">
                {activeSymbol} ${quotePrice.toFixed(2)}
              </Badge>
            )}

            <div className="ml-auto flex items-center gap-2">
              {draftSavedAt && (
                <span className="text-xs text-muted-foreground">
                  Draft saved {formatDateTime(draftSavedAt)}
                </span>
              )}
              <Button variant="ghost" size="sm" onClick={clearDraft} className="text-xs h-7">
                Clear draft
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Section 2: Trade setup (visible once symbol is analyzed) */}
      {activeSymbol && (
        <TradeSetupPanel
          symbol={activeSymbol}
          tradeType={tradeType}
          stockFields={stockFields}
          onStockFieldChange={handleStockFieldChange}
          optionLegs={optionLegs}
          onOptionLegsChange={setOptionLegs}
          optionStrategy={optionStrategy}
          onOptionStrategyChange={setOptionStrategy}
          onLogTrade={handleLogTrade}
        />
      )}

      {/* Empty state — no symbol analyzed yet */}
      {!activeSymbol && !isLoading && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-10 text-center">
            <ScanSearch className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-lg font-medium">Enter a symbol to get started</p>
            <p className="text-sm text-muted-foreground mt-1">
              Type a ticker above and click Analyze to load charts and plan your trade.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Middle row: 2 charts */}
      {(activeSymbol || isLoading) && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <CandlestickChart
              title="5m — 5 Days"
              data={chartData?.short ?? []}
              isLoading={isLoading}
            />
            <CandlestickChart
              title="1h — 30 Days"
              data={chartData?.medium ?? []}
              isLoading={isLoading}
            />
          </div>

          {/* Bottom row: wide chart + notes */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            <div className="lg:col-span-2">
              <CandlestickChart
                title="1h — 90 Days"
                data={chartData?.long ?? []}
                isLoading={isLoading}
                height={320}
              />
            </div>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">
                  Rationale / Notes
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Textarea
                  placeholder="Trade thesis, key levels, risk notes..."
                  rows={8}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </CardContent>
              <CardFooter className="flex gap-2 justify-end border-t pt-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => router.push("/dashboard")}
                >
                  Cancel
                </Button>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/trades">View Trades</Link>
                </Button>
                <Button size="sm" onClick={handleLogTrade} disabled={!activeSymbol}>
                  Log Trade →
                </Button>
              </CardFooter>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
