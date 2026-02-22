import type { Metadata } from "next";
import { PageHeader } from "@/components/app/shared/PageHeader";
import EvaluatePage from "@/components/app/evaluate/EvaluatePage";

export const metadata: Metadata = { title: "Trade Evaluation" };

export default function Page() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Trade Evaluation"
        description="Analyze a symbol before entering a trade"
      />
      <EvaluatePage />
    </div>
  );
}
