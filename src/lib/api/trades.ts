import apiRequest from "./client";
import type { Trade, CreateTradeInput, PaginatedResponse } from "@/types";

export const getTrades = (cursor?: string) =>
  apiRequest<PaginatedResponse<Trade>>(
    `/api/trades${cursor ? `?cursor=${cursor}` : ""}`
  );

export const getTrade = (id: string) =>
  apiRequest<Trade>(`/api/trades/${id}`);

export const createTrade = (data: CreateTradeInput) =>
  apiRequest<Trade>("/api/trades", {
    method: "POST",
    body: JSON.stringify(data),
  });

export const updateTrade = (id: string, data: Partial<CreateTradeInput>) =>
  apiRequest<Trade>(`/api/trades/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });

export const deleteTrade = (id: string) =>
  apiRequest<void>(`/api/trades/${id}`, { method: "DELETE" });
