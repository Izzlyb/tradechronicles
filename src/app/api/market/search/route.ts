import { NextResponse } from "next/server";
import YahooFinance from "yahoo-finance2";

const yahooFinance = new YahooFinance();

export async function GET(req: Request) {
  const url = new URL(req.url);
  const query = url.searchParams.get("q");

  if (!query || query.length < 1) {
    return NextResponse.json({ results: [] });
  }

  try {
    const results = await yahooFinance.search(query);
    return NextResponse.json(results);
  } catch (err) {
    console.error("[market/search] Error:", err);
    return NextResponse.json({ results: [] });
  }
}
