import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { db } from "@/db";
import { alerts } from "@/db/schema/watchlists";
import { eq } from "drizzle-orm";
import { z } from "zod";

const createSchema = z.object({
  symbol: z.string().min(1),
  condition: z.enum(["above", "below"]),
  targetPrice: z.number().positive(),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }
  const data = await db
    .select()
    .from(alerts)
    .where(eq(alerts.userId, session.user.id));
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
  const { symbol, condition, targetPrice } = parsed.data;
  const [alert] = await db
    .insert(alerts)
    .values({
      userId: session.user.id,
      symbol: symbol.toUpperCase(),
      condition,
      targetPrice: targetPrice.toString(),
    })
    .returning();
  return NextResponse.json(alert, { status: 201 });
}
