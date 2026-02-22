import { pgTable, text, timestamp, numeric, jsonb } from "drizzle-orm/pg-core";

type OptionLegRow = {
  id: string;
  action: "buy" | "sell";
  type: "call" | "put";
  strike: string;
  expiry: string;
  quantity: string;
  premium: string;
};
import { users } from "./users";

export const trades = pgTable("trades", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  symbol: text("symbol").notNull(),
  side: text("side", { enum: ["long", "short"] }).notNull(),
  entryPrice: numeric("entry_price", { precision: 18, scale: 8 }).notNull(),
  exitPrice: numeric("exit_price", { precision: 18, scale: 8 }),
  size: numeric("size", { precision: 18, scale: 8 }).notNull(),
  pnl: numeric("pnl", { precision: 18, scale: 8 }),
  notes: text("notes"),
  tags: jsonb("tags").$type<string[]>().default([]),
  tradeType: text("trade_type").$type<"stock" | "options">().notNull().default("stock"),
  optionLegs: jsonb("option_legs").$type<OptionLegRow[]>(),
  optionStrategy: text("option_strategy"),
  openedAt: timestamp("opened_at", { mode: "date" }).notNull(),
  closedAt: timestamp("closed_at", { mode: "date" }),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
});
