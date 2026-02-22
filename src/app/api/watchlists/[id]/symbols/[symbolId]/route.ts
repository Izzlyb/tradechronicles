import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { db } from "@/db";
import { watchlists, watchlistSymbols } from "@/db/schema/watchlists";
import { eq, and } from "drizzle-orm";

interface Params {
  params: Promise<{ id: string; symbolId: string }>;
}

export async function DELETE(_req: Request, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id: watchlistId, symbolId } = await params;

  // Verify user owns this watchlist
  const [watchlist] = await db
    .select()
    .from(watchlists)
    .where(and(eq(watchlists.id, watchlistId), eq(watchlists.userId, session.user.id)))
    .limit(1);

  if (!watchlist) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  await db
    .delete(watchlistSymbols)
    .where(
      and(
        eq(watchlistSymbols.id, symbolId),
        eq(watchlistSymbols.watchlistId, watchlistId)
      )
    );

  return new NextResponse(null, { status: 204 });
}
