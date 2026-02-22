import apiRequest from "./client";
import type { Watchlist, Alert } from "@/types";

export const getWatchlists = () =>
  apiRequest<Watchlist[]>("/api/watchlists");

export const createWatchlist = (data: { name: string }) =>
  apiRequest<Watchlist>("/api/watchlists", {
    method: "POST",
    body: JSON.stringify(data),
  });

export const deleteWatchlist = (id: string) =>
  apiRequest<void>(`/api/watchlists/${id}`, { method: "DELETE" });

export const addSymbolToWatchlist = (
  watchlistId: string,
  symbol: string
) =>
  apiRequest<void>(`/api/watchlists/${watchlistId}/symbols`, {
    method: "POST",
    body: JSON.stringify({ symbol }),
  });

export const getAlerts = () =>
  apiRequest<Alert[]>("/api/watchlists/alerts");

export const createAlert = (
  data: Pick<Alert, "symbol" | "condition" | "targetPrice">
) =>
  apiRequest<Alert>("/api/watchlists/alerts", {
    method: "POST",
    body: JSON.stringify(data),
  });

export const deleteAlert = (id: string) =>
  apiRequest<void>(`/api/watchlists/alerts/${id}`, { method: "DELETE" });
