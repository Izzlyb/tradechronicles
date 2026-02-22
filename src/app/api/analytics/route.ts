import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { db } from "@/db";
import { trades } from "@/db/schema/trades";
import { eq } from "drizzle-orm";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const allTrades = await db
    .select()
    .from(trades)
    .where(eq(trades.userId, session.user.id));

  const closedTrades = allTrades.filter((t) => t.closedAt && t.pnl);
  const totalTrades = allTrades.length;
  const winningTrades = closedTrades.filter(
    (t) => parseFloat(t.pnl!) > 0
  );
  const losingTrades = closedTrades.filter(
    (t) => parseFloat(t.pnl!) < 0
  );
  const winRate =
    closedTrades.length > 0
      ? winningTrades.length / closedTrades.length
      : 0;
  const totalPnl = closedTrades.reduce(
    (sum, t) => sum + parseFloat(t.pnl!),
    0
  );

  const avgWin =
    winningTrades.length > 0
      ? winningTrades.reduce((sum, t) => sum + parseFloat(t.pnl!), 0) /
        winningTrades.length
      : 0;
  const avgLoss =
    losingTrades.length > 0
      ? Math.abs(
          losingTrades.reduce((sum, t) => sum + parseFloat(t.pnl!), 0) /
            losingTrades.length
        )
      : 0;
  const avgRRR = avgLoss > 0 ? avgWin / avgLoss : 0;

  // Equity curve
  const sorted = [...closedTrades].sort(
    (a, b) =>
      new Date(a.openedAt).getTime() - new Date(b.openedAt).getTime()
  );
  let equity = 0;
  const equityCurve = sorted.map((t) => {
    equity += parseFloat(t.pnl!);
    return {
      date: t.openedAt.toISOString().split("T")[0],
      equity: parseFloat(equity.toFixed(2)),
    };
  });

  return NextResponse.json({
    totalTrades,
    winRate,
    avgRRR,
    totalPnl,
    maxDrawdown: 0,
    equityCurve,
  });
}
