import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { db } from "@/db";
import { trades } from "@/db/schema/trades";
import { eq, desc } from "drizzle-orm";
import { z } from "zod";
import { auditLog } from "@/lib/utils/auditLog";

const optionLegSchema = z.object({
  id: z.string(),
  action: z.enum(["buy", "sell"]),
  type: z.enum(["call", "put"]),
  strike: z.string(),
  expiry: z.string(),
  quantity: z.string(),
  premium: z.string(),
});

const createSchema = z.object({
  symbol: z.string().min(1),
  side: z.enum(["long", "short"]),
  entryPrice: z.number().positive(),
  exitPrice: z.number().positive().optional(),
  size: z.number().positive(),
  notes: z.string().optional(),
  tags: z.array(z.string()).optional(),
  openedAt: z.string(),
  closedAt: z.string().optional(),
  tradeType: z.enum(["stock", "options"]).default("stock"),
  optionStrategy: z.string().optional(),
  optionLegs: z.array(optionLegSchema).optional(),
});

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const limit = 21;

  const result = await db
    .select()
    .from(trades)
    .where(eq(trades.userId, session.user.id))
    .orderBy(desc(trades.openedAt))
    .limit(limit);

  const hasMore = result.length > 20;
  const data = hasMore ? result.slice(0, 20) : result;

  return NextResponse.json({
    data,
    nextCursor: hasMore ? data[data.length - 1]?.id ?? null : null,
  });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = createSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { message: "Invalid input", errors: parsed.error.issues },
        { status: 400 }
      );
    }

    const {
      entryPrice, exitPrice, openedAt, closedAt, tags, symbol, side, size, notes,
      tradeType, optionStrategy, optionLegs,
    } = parsed.data;

    let pnl: string | undefined;
    if (exitPrice !== undefined && closedAt) {
      const pnlValue =
        side === "long"
          ? (exitPrice - entryPrice) * size
          : (entryPrice - exitPrice) * size;
      pnl = pnlValue.toFixed(8);
    }

    const [trade] = await db
      .insert(trades)
      .values({
        userId: session.user.id,
        symbol,
        side,
        size: size.toString(),
        notes,
        entryPrice: entryPrice.toString(),
        exitPrice: exitPrice?.toString(),
        pnl,
        openedAt: new Date(openedAt),
        closedAt: closedAt ? new Date(closedAt) : undefined,
        tags: tags ?? [],
        tradeType: tradeType ?? "stock",
        optionStrategy: optionStrategy ?? null,
        optionLegs: optionLegs ?? null,
      })
      .returning();

    const ip = req.headers.get("x-forwarded-for");
    await auditLog({
      userId: session.user.id,
      action: "CREATE",
      entity: "trade",
      entityId: trade.id,
      after: trade,
      ip,
    });

    return NextResponse.json(trade, { status: 201 });
  } catch {
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}
