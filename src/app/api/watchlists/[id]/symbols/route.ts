import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { db } from "@/db";
import { watchlists, watchlistSymbols } from "@/db/schema/watchlists";
import { eq, and } from "drizzle-orm";
import { z } from "zod";
import YahooFinance from "yahoo-finance2";

const yahooFinance = new YahooFinance();

const addSchema = z.object({
  symbol: z.string().min(1),
});

interface Params {
  params: Promise<{ id: string }>;
}

export async function POST(req: Request, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id: watchlistId } = await params;

  // Verify user owns this watchlist
  const [watchlist] = await db
    .select()
    .from(watchlists)
    .where(and(eq(watchlists.id, watchlistId), eq(watchlists.userId, session.user.id)))
    .limit(1);

  if (!watchlist) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = addSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: "Invalid input" }, { status: 400 });
  }

  const symbol = parsed.data.symbol.toUpperCase();

  // Fetch quote to get company name, sector, industry
  let companyName: string | null = null;
  let sector: string | null = null;
  let industry: string | null = null;

  try {
    const quote = await yahooFinance.quote(symbol);
    companyName = (quote as Record<string, unknown>).longName as string ?? null;
    sector = (quote as Record<string, unknown>).sector as string ?? null;
    industry = (quote as Record<string, unknown>).industry as string ?? null;
  } catch {
    // If quote fetch fails, still add the symbol without metadata
  }

  const [row] = await db
    .insert(watchlistSymbols)
    .values({ watchlistId, symbol, companyName, sector, industry })
    .returning();

  return NextResponse.json(row, { status: 201 });
}
