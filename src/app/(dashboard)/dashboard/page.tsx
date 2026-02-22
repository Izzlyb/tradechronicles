import type { Metadata } from "next";
import { auth } from "@/lib/auth/auth";
import { db } from "@/db";

export const dynamic = "force-dynamic";
import { trades } from "@/db/schema/trades";
import { eq, desc } from "drizzle-orm";
import { PageHeader } from "@/components/app/shared/PageHeader";
import { StatsCard } from "@/components/app/shared/StatsCard";
import { formatCurrency, formatPercent } from "@/lib/utils/formatters";
import { TrendingUp, TrendingDown, Activity, DollarSign } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils/formatters";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const session = await auth();
  const userId = session?.user?.id;

  const allTrades = userId
    ? await db
        .select()
        .from(trades)
        .where(eq(trades.userId, userId))
        .orderBy(desc(trades.openedAt))
    : [];

  const closedTrades = allTrades.filter((t) => t.closedAt);
  const totalPnl = closedTrades.reduce(
    (sum, t) => sum + parseFloat(t.pnl ?? "0"),
    0
  );
  const winningTrades = closedTrades.filter(
    (t) => parseFloat(t.pnl ?? "0") > 0
  );
  const winRate =
    closedTrades.length > 0
      ? (winningTrades.length / closedTrades.length) * 100
      : 0;
  const recentTrades = allTrades.slice(0, 5);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${session?.user?.name ?? "Trader"}`}
        description="Here&apos;s your trading overview"
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Total P&L"
          value={formatCurrency(totalPnl)}
          icon={DollarSign}
          trend={totalPnl >= 0 ? "up" : "down"}
          subtitle={`${closedTrades.length} closed trades`}
        />
        <StatsCard
          title="Win Rate"
          value={formatPercent(winRate)}
          icon={Activity}
          trend={winRate >= 50 ? "up" : "down"}
          subtitle={`${winningTrades.length} winners`}
        />
        <StatsCard
          title="Open Trades"
          value={allTrades.filter((t) => !t.closedAt).length}
          icon={TrendingUp}
          subtitle="Active positions"
        />
        <StatsCard
          title="Total Trades"
          value={allTrades.length}
          icon={TrendingDown}
          subtitle="All time"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Trades</CardTitle>
        </CardHeader>
        <CardContent>
          {recentTrades.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No trades yet. Start by adding your first trade.
            </p>
          ) : (
            <div className="space-y-3">
              {recentTrades.map((trade) => (
                <div
                  key={trade.id}
                  className="flex items-center justify-between py-2 border-b border-border last:border-0"
                >
                  <div className="flex items-center gap-3">
                    <Badge
                      variant={trade.side === "long" ? "default" : "secondary"}
                    >
                      {trade.side.toUpperCase()}
                    </Badge>
                    <div>
                      <p className="text-sm font-medium">{trade.symbol}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(trade.openedAt)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p
                      className={`text-sm font-medium ${
                        parseFloat(trade.pnl ?? "0") >= 0
                          ? "text-green-600 dark:text-green-400"
                          : "text-red-600 dark:text-red-400"
                      }`}
                    >
                      {trade.pnl ? formatCurrency(trade.pnl) : "Open"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
