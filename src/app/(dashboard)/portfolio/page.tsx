import type { Metadata } from "next";
import { auth } from "@/lib/auth/auth";
import { db } from "@/db";

export const dynamic = "force-dynamic";
import { positions } from "@/db/schema/positions";
import { eq } from "drizzle-orm";
import { PageHeader } from "@/components/app/shared/PageHeader";
import { PositionsTable } from "@/components/app/portfolio/PositionsTable";

export const metadata: Metadata = { title: "Portfolio" };

export default async function PortfolioPage() {
  const session = await auth();
  const userId = session?.user?.id;

  const data = userId
    ? await db
        .select()
        .from(positions)
        .where(eq(positions.userId, userId))
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Portfolio"
        description="Your open positions and allocation"
      />
      <PositionsTable data={data} />
    </div>
  );
}
