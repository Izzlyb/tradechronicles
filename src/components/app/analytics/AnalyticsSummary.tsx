"use client";

import dynamic from "next/dynamic";
import { StatsCard } from "@/components/app/shared/StatsCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatPercent } from "@/lib/utils/formatters";
import { Activity, TrendingUp, Target, DollarSign } from "lucide-react";

const EquityCurveChart = dynamic(
  () =>
    import("./EquityCurveChart").then((m) => ({ default: m.EquityCurveChart })),
  { ssr: false, loading: () => <div className="h-64 animate-pulse bg-muted rounded-md" /> }
);

interface AnalyticsSummaryProps {
  totalTrades: number;
  closedTrades: number;
  winRate: number;
  totalPnl: number;
  trades: { date: string; pnl: number }[];
}

export function AnalyticsSummary({
  totalTrades,
  closedTrades,
  winRate,
  totalPnl,
  trades,
}: AnalyticsSummaryProps) {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Total Trades"
          value={totalTrades}
          icon={Activity}
          subtitle={`${closedTrades} closed`}
        />
        <StatsCard
          title="Win Rate"
          value={formatPercent(winRate)}
          icon={Target}
          trend={winRate >= 50 ? "up" : "down"}
        />
        <StatsCard
          title="Total P&L"
          value={formatCurrency(totalPnl)}
          icon={DollarSign}
          trend={totalPnl >= 0 ? "up" : "down"}
        />
        <StatsCard
          title="Closed Trades"
          value={closedTrades}
          icon={TrendingUp}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Equity Curve</CardTitle>
        </CardHeader>
        <CardContent>
          {trades.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-muted-foreground text-sm">
              No closed trades to display
            </div>
          ) : (
            <EquityCurveChart trades={trades} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
