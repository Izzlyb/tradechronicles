import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth/auth";
import { db } from "@/db";

export const dynamic = "force-dynamic";
import { trades } from "@/db/schema/trades";
import { eq, and } from "drizzle-orm";
import { PageHeader } from "@/components/app/shared/PageHeader";
import { TradeDetail } from "@/components/app/trades/TradeDetail";

export const metadata: Metadata = { title: "Trade Detail" };

interface Props {
  params: Promise<{ id: string }>;
}

export default async function TradeDetailPage({ params }: Props) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user?.id) notFound();

  const result = await db
    .select()
    .from(trades)
    .where(and(eq(trades.id, id), eq(trades.userId, session.user.id)))
    .limit(1);

  if (!result[0]) notFound();

  return (
    <div className="space-y-6 max-w-2xl">
      <PageHeader
        title={`${result[0].symbol} — ${result[0].side.toUpperCase()}`}
        description="Trade details"
      />
      <TradeDetail trade={result[0]} />
    </div>
  );
}
