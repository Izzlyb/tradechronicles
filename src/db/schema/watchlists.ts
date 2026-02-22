import { pgTable, text, timestamp, boolean, numeric } from "drizzle-orm/pg-core";
import { users } from "./users";

export const watchlists = pgTable("watchlists", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});

export const watchlistSymbols = pgTable("watchlist_symbols", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  watchlistId: text("watchlist_id")
    .notNull()
    .references(() => watchlists.id, { onDelete: "cascade" }),
  symbol: text("symbol").notNull(),
  companyName: text("company_name"),
  sector: text("sector"),
  industry: text("industry"),
  addedAt: timestamp("added_at", { mode: "date" }).notNull().defaultNow(),
});

export const alerts = pgTable("alerts", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  symbol: text("symbol").notNull(),
  condition: text("condition", { enum: ["above", "below"] }).notNull(),
  targetPrice: numeric("target_price", { precision: 18, scale: 8 }).notNull(),
  isActive: boolean("is_active").notNull().default(true),
  triggeredAt: timestamp("triggered_at", { mode: "date" }),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});
