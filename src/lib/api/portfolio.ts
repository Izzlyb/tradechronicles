import apiRequest from "./client";
import type { Position } from "@/types";

export const getPositions = () =>
  apiRequest<Position[]>("/api/portfolio");

export const createPosition = (data: Omit<Position, "id" | "userId" | "openedAt">) =>
  apiRequest<Position>("/api/portfolio", {
    method: "POST",
    body: JSON.stringify(data),
  });

export const updatePosition = (
  id: string,
  data: Partial<Omit<Position, "id" | "userId">>
) =>
  apiRequest<Position>(`/api/portfolio/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });

export const deletePosition = (id: string) =>
  apiRequest<void>(`/api/portfolio/${id}`, { method: "DELETE" });
