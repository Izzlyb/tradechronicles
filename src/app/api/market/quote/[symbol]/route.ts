import { NextResponse } from "next/server";
import YahooFinance from "yahoo-finance2";

const yahooFinance = new YahooFinance();

interface Params {
  params: Promise<{ symbol: string }>;
}

export async function GET(_req: Request, { params }: Params) {
  const { symbol } = await params;
  try {
    const quote = await yahooFinance.quote(symbol.toUpperCase());
    return NextResponse.json(quote);
  } catch (err) {
    console.error("[market/quote] Error:", err);
    return NextResponse.json(
      { message: "Failed to fetch quote" },
      { status: 502 }
    );
  }
}
