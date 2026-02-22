import apiRequest from "./client";

export interface AnalyticsSummary {
  totalTrades: number;
  winRate: number;
  avgRRR: number;
  totalPnl: number;
  maxDrawdown: number;
  equityCurve: { date: string; equity: number }[];
}

export const getAnalytics = (period?: string) =>
  apiRequest<AnalyticsSummary>(
    `/api/analytics${period ? `?period=${period}` : ""}`
  );
