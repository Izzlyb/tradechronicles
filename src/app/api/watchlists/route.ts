import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { db } from "@/db";
import { watchlists } from "@/db/schema/watchlists";
import { eq } from "drizzle-orm";
import { z } from "zod";

const createSchema = z.object({ name: z.string().min(1) });

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }
  const data = await db
    .select()
    .from(watchlists)
    .where(eq(watchlists.userId, session.user.id));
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
  const [wl] = await db
    .insert(watchlists)
    .values({ userId: session.user.id, name: parsed.data.name })
    .returning();
  return NextResponse.json(wl, { status: 201 });
}
