import type { Metadata } from "next";
import Link from "next/link";
import { auth } from "@/lib/auth/auth";
import { db } from "@/db";

export const dynamic = "force-dynamic";
import { trades } from "@/db/schema/trades";
import { eq, desc } from "drizzle-orm";
import { PageHeader } from "@/components/app/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { TradesTable } from "@/components/app/trades/TradesTable";

export const metadata: Metadata = { title: "Trades" };

export default async function TradesPage() {
  const session = await auth();
  const userId = session?.user?.id;

  const data = userId
    ? await db
        .select()
        .from(trades)
        .where(eq(trades.userId, userId))
        .orderBy(desc(trades.openedAt))
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Trades"
        description="Track and manage all your trades"
      >
        <Button asChild>
          <Link href="/trades/new">
            <Plus className="mr-2 h-4 w-4" />
            New Trade
          </Link>
        </Button>
      </PageHeader>
      <TradesTable data={data} />
    </div>
  );
}
