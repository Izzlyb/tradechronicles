import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/app/shared/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import NewTradeFormWrapper from "./NewTradeFormWrapper";

export const metadata: Metadata = { title: "New Trade" };

export default function NewTradePage() {
  return (
    <div className="space-y-4 max-w-2xl">
      <PageHeader
        title="New Trade"
        description="Record a new trade entry"
      />
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
        <NewTradeFormWrapper />
      </Suspense>
    </div>
  );
}
