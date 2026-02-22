import { NextResponse } from "next/server";
import YahooFinance from "yahoo-finance2";

const yahooFinance = new YahooFinance();

const VALID_INTERVALS = ["1m", "5m", "15m", "30m", "1h", "1d", "1wk", "1mo"] as const;
type ValidInterval = (typeof VALID_INTERVALS)[number];

interface Params {
  params: Promise<{ symbol: string }>;
}

export async function GET(req: Request, { params }: Params) {
  const { symbol } = await params;
  const url = new URL(req.url);
  const period1 = url.searchParams.get("from") ?? "2024-01-01";
  const period2 = url.searchParams.get("to") ?? new Date().toISOString().split("T")[0];
  const rawInterval = url.searchParams.get("interval") ?? "1d";
  const interval: ValidInterval = VALID_INTERVALS.includes(rawInterval as ValidInterval)
    ? (rawInterval as ValidInterval)
    : "1d";

  try {
    // chart() supports all intervals including intraday (5m, 1h, etc.)
    const result = await yahooFinance.chart(symbol.toUpperCase(), {
      period1,
      period2,
      interval,
    });
    return NextResponse.json(result.quotes);
  } catch (err) {
    console.error("[market/historical] Error:", err);
    return NextResponse.json(
      { message: "Failed to fetch historical data" },
      { status: 502 }
    );
  }
}
