export type Role = "admin" | "user" | "viewer";

export type Permission =
  | "trades:read"
  | "trades:write"
  | "portfolio:read"
  | "portfolio:write"
  | "analytics:read"
  | "watchlists:read"
  | "watchlists:write"
  | "admin:panel"
  | "users:manage";

export interface User {
  id: string;
  email: string;
  name?: string | null;
  role: Role;
  image?: string | null;
  createdAt: Date;
}

export interface OptionLeg {
  id: string;
  action: "buy" | "sell";
  type: "call" | "put";
  strike: string;
  expiry: string;
  quantity: string;
  premium: string;
}

export interface Trade {
  id: string;
  userId: string;
  symbol: string;
  side: "long" | "short";
  entryPrice: string;
  exitPrice?: string | null;
  size: string;
  pnl?: string | null;
  notes?: string | null;
  tags: string[] | null;
  tradeType: "stock" | "options";
  optionLegs?: OptionLeg[] | null;
  optionStrategy?: string | null;
  openedAt: Date;
  closedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateTradeInput {
  symbol: string;
  side: "long" | "short";
  entryPrice: number;
  exitPrice?: number;
  size: number;
  notes?: string;
  tags?: string[];
  openedAt: Date;
  closedAt?: Date;
}

export interface Position {
  id: string;
  userId: string;
  symbol: string;
  side: "long" | "short";
  size: string;
  avgEntryPrice: string;
  currentPrice?: string | null;
  unrealizedPnl?: string | null;
  openedAt: Date;
}

export interface Watchlist {
  id: string;
  userId: string;
  name: string;
  symbols: WatchlistSymbol[];
  createdAt: Date;
}

export interface WatchlistSymbol {
  id: string;
  watchlistId: string;
  symbol: string;
  companyName?: string | null;
  sector?: string | null;
  industry?: string | null;
  addedAt: Date;
}

export interface Alert {
  id: string;
  userId: string;
  symbol: string;
  condition: "above" | "below";
  targetPrice: string;
  isActive: boolean;
  triggeredAt?: Date | null;
  createdAt: Date;
}

export interface AuditLog {
  id: string;
  userId?: string | null;
  action: "CREATE" | "UPDATE" | "DELETE";
  entity: string;
  entityId: string;
  before?: unknown;
  after?: unknown;
  ip?: string | null;
  userAgent?: string | null;
  createdAt: Date;
}

export interface ApiError {
  message: string;
  code?: string;
  status?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  nextCursor?: string | null;
  total?: number;
}
