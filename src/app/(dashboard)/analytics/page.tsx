import type { Metadata } from "next";
import { auth } from "@/lib/auth/auth";
import { db } from "@/db";

export const dynamic = "force-dynamic";
import { trades } from "@/db/schema/trades";
import { eq } from "drizzle-orm";
import { PageHeader } from "@/components/app/shared/PageHeader";
import { AnalyticsSummary } from "@/components/app/analytics/AnalyticsSummary";

export const metadata: Metadata = { title: "Analytics" };

export default async function AnalyticsPage() {
  const session = await auth();
  const userId = session?.user?.id;

  const allTrades = userId
    ? await db.select().from(trades).where(eq(trades.userId, userId))
    : [];

  const closedTrades = allTrades.filter((t) => t.closedAt);
  const winningTrades = closedTrades.filter(
    (t) => parseFloat(t.pnl ?? "0") > 0
  );
  const totalPnl = closedTrades.reduce(
    (sum, t) => sum + parseFloat(t.pnl ?? "0"),
    0
  );
  const winRate =
    closedTrades.length > 0
      ? (winningTrades.length / closedTrades.length) * 100
      : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics"
        description="Performance insights and statistics"
      />
      <AnalyticsSummary
        totalTrades={allTrades.length}
        closedTrades={closedTrades.length}
        winRate={winRate}
        totalPnl={totalPnl}
        trades={closedTrades.map((t) => ({
          date: t.openedAt.toISOString(),
          pnl: parseFloat(t.pnl ?? "0"),
        }))}
      />
    </div>
  );
}
