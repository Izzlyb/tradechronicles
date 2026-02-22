"use client";

import { useSearchParams } from "next/navigation";
import { TradeForm } from "@/components/app/trades/TradeForm";

export default function NewTradeFormWrapper() {
  const params = useSearchParams();

  const defaultValues = {
    symbol: params.get("symbol") ?? "",
    side: (params.get("side") as "long" | "short") || undefined,
    entryPrice: params.get("entryPrice") ?? "",
    size: params.get("size") ?? "",
    tradeType: (params.get("tradeType") as "stock" | "options") || undefined,
  };

  return <TradeForm defaultValues={defaultValues} />;
}
