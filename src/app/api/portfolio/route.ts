import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { db } from "@/db";
import { positions } from "@/db/schema/positions";
import { eq } from "drizzle-orm";
import { z } from "zod";

const createSchema = z.object({
  symbol: z.string().min(1),
  side: z.enum(["long", "short"]),
  size: z.number().positive(),
  avgEntryPrice: z.number().positive(),
  currentPrice: z.number().positive().optional(),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }
  const data = await db
    .select()
    .from(positions)
    .where(eq(positions.userId, session.user.id));
  return NextResponse.json(data);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: "Invalid input" }, { status: 400 });
  }

  const { size, avgEntryPrice, currentPrice, ...rest } = parsed.data;

  const unrealizedPnl =
    currentPrice !== undefined
      ? rest.side === "long"
        ? ((currentPrice - avgEntryPrice) * size).toFixed(8)
        : ((avgEntryPrice - currentPrice) * size).toFixed(8)
      : null;

  const [position] = await db
    .insert(positions)
    .values({
      ...rest,
      userId: session.user.id,
      size: size.toString(),
      avgEntryPrice: avgEntryPrice.toString(),
      currentPrice: currentPrice?.toString(),
      unrealizedPnl,
    })
    .returning();

  return NextResponse.json(position, { status: 201 });
}
