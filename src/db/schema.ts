import {
  pgTable,
  serial,
  text,
  doublePrecision,
  integer,
  boolean,
  timestamp,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

export const wallets = pgTable(
  "wallets",
  {
    id: serial("id").primaryKey(),
    sessionId: text("session_id").notNull(),
    mode: text("mode").notNull(), // 'live' (simulated capital) | 'demo' (practice)
    balance: doublePrecision("balance").notNull().default(0),
    startingBalance: doublePrecision("starting_balance").notNull().default(0),
    totalDeposited: doublePrecision("total_deposited").notNull().default(0),
    totalWithdrawn: doublePrecision("total_withdrawn").notNull().default(0),
    realizedPnl: doublePrecision("realized_pnl").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("wallets_session_mode_idx").on(t.sessionId, t.mode)]
);

export const deposits = pgTable(
  "deposits",
  {
    id: serial("id").primaryKey(),
    sessionId: text("session_id").notNull(),
    walletId: integer("wallet_id")
      .notNull()
      .references(() => wallets.id, { onDelete: "cascade" }),
    mode: text("mode").notNull(),
    amount: doublePrecision("amount").notNull(),
    method: text("method").notNull(),
    status: text("status").notNull().default("SETTLED"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("deposits_session_idx").on(t.sessionId)]
);

export const positions = pgTable(
  "positions",
  {
    id: serial("id").primaryKey(),
    sessionId: text("session_id").notNull(),
    walletId: integer("wallet_id")
      .notNull()
      .references(() => wallets.id, { onDelete: "cascade" }),
    mode: text("mode").notNull(),
    symbol: text("symbol").notNull(),
    side: text("side").notNull(), // LONG | SHORT
    entryPrice: doublePrecision("entry_price").notNull(),
    exitPrice: doublePrecision("exit_price"),
    quantity: doublePrecision("quantity").notNull(),
    margin: doublePrecision("margin").notNull(),
    leverage: integer("leverage").notNull().default(1),
    takeProfit: doublePrecision("take_profit"),
    stopLoss: doublePrecision("stop_loss"),
    status: text("status").notNull().default("OPEN"), // OPEN | CLOSED | LIQUIDATED
    pnl: doublePrecision("pnl").notNull().default(0),
    pnlPct: doublePrecision("pnl_pct").notNull().default(0),
    source: text("source").notNull().default("MANUAL"), // MANUAL | BEN AI | SCENARIO
    openedAt: timestamp("opened_at").notNull().defaultNow(),
    closedAt: timestamp("closed_at"),
  },
  (t) => [index("positions_session_idx").on(t.sessionId)]
);

export const signals = pgTable(
  "signals",
  {
    id: serial("id").primaryKey(),
    symbol: text("symbol").notNull(),
    signal: text("signal").notNull(), // STRONG BUY | BUY | HOLD | SELL | STRONG SELL
    direction: text("direction").notNull(), // BULLISH | BEARISH | NEUTRAL
    confidence: doublePrecision("confidence").notNull(),
    price: doublePrecision("price").notNull(),
    targetPrice: doublePrecision("target_price").notNull(),
    stopPrice: doublePrecision("stop_price").notNull(),
    horizon: text("horizon").notNull(),
    rationale: text("rationale").notNull(), // JSON array
    indicators: text("indicators").notNull(), // JSON object
    resolved: boolean("resolved").notNull().default(false),
    outcome: text("outcome"), // HIT | MISS | PENDING
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("signals_symbol_idx").on(t.symbol)]
);

export const chatMessages = pgTable(
  "chat_messages",
  {
    id: serial("id").primaryKey(),
    sessionId: text("session_id").notNull(),
    role: text("role").notNull(), // user | ben
    content: text("content").notNull(),
    meta: text("meta"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("chat_session_idx").on(t.sessionId)]
);

export type Wallet = typeof wallets.$inferSelect;
export type Position = typeof positions.$inferSelect;
export type Deposit = typeof deposits.$inferSelect;
export type SignalRow = typeof signals.$inferSelect;
export type ChatMessage = typeof chatMessages.$inferSelect;
