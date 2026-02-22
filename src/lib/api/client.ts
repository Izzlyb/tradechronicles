import { env } from "@/env";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public data?: unknown
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function apiRequest<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const baseUrl =
    typeof window !== "undefined"
      ? ""
      : (env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000");

  const url = `${baseUrl}${path}`;

  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  if (!res.ok) {
    const error = await res
      .json()
      .catch(() => ({ message: res.statusText }));
    throw new ApiError(
      res.status,
      (error as { message?: string }).message ?? "Request failed",
      error
    );
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export default apiRequest;
