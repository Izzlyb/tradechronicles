import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { db } from "@/db";
import { trades } from "@/db/schema/trades";
import { eq, and } from "drizzle-orm";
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

const updateSchema = z.object({
  symbol: z.string().min(1).optional(),
  side: z.enum(["long", "short"]).optional(),
  entryPrice: z.number().positive().optional(),
  exitPrice: z.number().positive().optional().nullable(),
  size: z.number().positive().optional(),
  notes: z.string().optional().nullable(),
  tags: z.array(z.string()).optional(),
  openedAt: z.string().optional(),
  closedAt: z.string().optional().nullable(),
  tradeType: z.enum(["stock", "options"]).optional(),
  optionStrategy: z.string().optional().nullable(),
  optionLegs: z.array(optionLegSchema).optional().nullable(),
});

interface Params {
  params: Promise<{ id: string }>;
}

export async function GET(_req: Request, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const result = await db
    .select()
    .from(trades)
    .where(and(eq(trades.id, id), eq(trades.userId, session.user.id)))
    .limit(1);

  if (!result[0]) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }
  return NextResponse.json(result[0]);
}

export async function PATCH(req: Request, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;

  const existing = await db
    .select()
    .from(trades)
    .where(and(eq(trades.id, id), eq(trades.userId, session.user.id)))
    .limit(1);

  if (!existing[0]) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Invalid input" },
      { status: 400 }
    );
  }

  const { entryPrice, exitPrice, openedAt, closedAt, ...rest } = parsed.data;
  const updateData: Record<string, unknown> = {
    ...rest,
    updatedAt: new Date(),
  };
  if (entryPrice !== undefined) updateData.entryPrice = entryPrice.toString();
  if (exitPrice !== undefined)
    updateData.exitPrice = exitPrice?.toString() ?? null;
  if (openedAt !== undefined) updateData.openedAt = new Date(openedAt);
  if (closedAt !== undefined)
    updateData.closedAt = closedAt ? new Date(closedAt) : null;

  const [updated] = await db
    .update(trades)
    .set(updateData)
    .where(and(eq(trades.id, id), eq(trades.userId, session.user.id)))
    .returning();

  await auditLog({
    userId: session.user.id,
    action: "UPDATE",
    entity: "trade",
    entityId: id,
    before: existing[0],
    after: updated,
  });

  return NextResponse.json(updated);
}

export async function DELETE(_req: Request, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;

  const existing = await db
    .select()
    .from(trades)
    .where(and(eq(trades.id, id), eq(trades.userId, session.user.id)))
    .limit(1);

  if (!existing[0]) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  await db
    .delete(trades)
    .where(and(eq(trades.id, id), eq(trades.userId, session.user.id)));

  await auditLog({
    userId: session.user.id,
    action: "DELETE",
    entity: "trade",
    entityId: id,
    before: existing[0],
  });

  return new NextResponse(null, { status: 204 });
}
