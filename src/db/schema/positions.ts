import { pgTable, text, timestamp, numeric } from "drizzle-orm/pg-core";
import { users } from "./users";

export const positions = pgTable("positions", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  symbol: text("symbol").notNull(),
  side: text("side", { enum: ["long", "short"] }).notNull(),
  size: numeric("size", { precision: 18, scale: 8 }).notNull(),
  avgEntryPrice: numeric("avg_entry_price", { precision: 18, scale: 8 }).notNull(),
  currentPrice: numeric("current_price", { precision: 18, scale: 8 }),
  unrealizedPnl: numeric("unrealized_pnl", { precision: 18, scale: 8 }),
  openedAt: timestamp("opened_at", { mode: "date" }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
});
