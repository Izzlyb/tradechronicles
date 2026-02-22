import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { db } from "@/db";
import { alerts } from "@/db/schema/watchlists";
import { eq, and } from "drizzle-orm";

interface Params {
  params: Promise<{ id: string }>;
}

export async function DELETE(_req: Request, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  await db
    .delete(alerts)
    .where(and(eq(alerts.id, id), eq(alerts.userId, session.user.id)));
  return new NextResponse(null, { status: 204 });
}
