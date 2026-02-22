import type { Metadata } from "next";
import { auth } from "@/lib/auth/auth";
import { db } from "@/db";

export const dynamic = "force-dynamic";
import { watchlists, watchlistSymbols, alerts } from "@/db/schema/watchlists";
import { eq, inArray } from "drizzle-orm";
import { PageHeader } from "@/components/app/shared/PageHeader";
import { WatchlistsView } from "@/components/app/watchlists/WatchlistsView";

export const metadata: Metadata = { title: "Watchlists" };

export default async function WatchlistsPage() {
  const session = await auth();
  const userId = session?.user?.id;

  const rawWatchlists = userId
    ? await db.select().from(watchlists).where(eq(watchlists.userId, userId))
    : [];

  const allSymbols =
    rawWatchlists.length > 0
      ? await db
          .select()
          .from(watchlistSymbols)
          .where(inArray(watchlistSymbols.watchlistId, rawWatchlists.map((w) => w.id)))
      : [];

  const userWatchlists = rawWatchlists.map((w) => ({
    ...w,
    symbols: allSymbols.filter((s) => s.watchlistId === w.id),
  }));

  const userAlerts = userId
    ? await db.select().from(alerts).where(eq(alerts.userId, userId))
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Watchlists"
        description="Monitor your favorite symbols and set price alerts"
      />
      <WatchlistsView watchlists={userWatchlists} alerts={userAlerts} />
    </div>
  );
}
