import "server-only";
import { and, eq, desc } from "drizzle-orm";
import { db } from "@/db";
import { deposits, positions, wallets, type Position, type Wallet } from "@/db/schema";
import { getOverview, ASSETS } from "@/lib/market";
import { DEMO_STARTING_BALANCE, getWallet, updateWalletBalance } from "@/lib/session";

export type LivePosition = Position & {
  markPrice: number;
  livePnl: number;
  livePnlPct: number;
};

export async function getCurrentPrices(): Promise<Record<string, number>> {
  const overview = await getOverview();
  return Object.fromEntries(overview.items.map((i) => [i.symbol, i.price]));
}

export function computePnl(pos: {
  side: string;
  entryPrice: number;
  quantity: number;
  margin: number;
}, markPrice: number) {
  const dir = pos.side === "LONG" ? 1 : -1;
  const pnl = (markPrice - pos.entryPrice) * pos.quantity * dir;
  const pnlPct = pos.margin > 0 ? (pnl / pos.margin) * 100 : 0;
  return { pnl, pnlPct };
}

function shouldClose(pos: Position, markPrice: number): "TAKE_PROFIT" | "STOP_LOSS" | "LIQUIDATED" | null {
  const { pnlPct } = computePnl(pos, markPrice);
  if (pnlPct <= -95) return "LIQUIDATED";
  if (pos.takeProfit && pos.takeProfit > 0) {
    if (pos.side === "LONG" && markPrice >= pos.takeProfit) return "TAKE_PROFIT";
    if (pos.side === "SHORT" && markPrice <= pos.takeProfit) return "TAKE_PROFIT";
  }
  if (pos.stopLoss && pos.stopLoss > 0) {
    if (pos.side === "LONG" && markPrice <= pos.stopLoss) return "STOP_LOSS";
    if (pos.side === "SHORT" && markPrice >= pos.stopLoss) return "STOP_LOSS";
  }
  return null;
}

export async function settlePosition(
  pos: Position,
  markPrice: number,
  reason?: "TAKE_PROFIT" | "STOP_LOSS" | "LIQUIDATED" | "MANUAL"
) {
  const raw = computePnl(pos, markPrice);
  const clampedPnl = Math.max(-pos.margin, raw.pnl);
  const status = reason === "LIQUIDATED" ? "LIQUIDATED" : "CLOSED";
  const credit = Math.max(0, pos.margin + clampedPnl);

  await db.transaction(async (tx) => {
    await tx
      .update(positions)
      .set({
        status,
        exitPrice: markPrice,
        pnl: Number(clampedPnl.toFixed(4)),
        pnlPct: Number(raw.pnlPct.toFixed(2)),
        closedAt: new Date(),
      })
      .where(eq(positions.id, pos.id));

    const [wallet] = await tx.select().from(wallets).where(eq(wallets.id, pos.walletId));
    if (wallet) {
      await tx
        .update(wallets)
        .set({
          balance: Number((wallet.balance + credit).toFixed(4)),
          realizedPnl: Number((wallet.realizedPnl + clampedPnl).toFixed(4)),
          updatedAt: new Date(),
        })
        .where(eq(wallets.id, wallet.id));
    }
  });
}

export async function settleOpenPositions(sessionId: string, prices?: Record<string, number>) {
  const map = prices ?? (await getCurrentPrices());
  const open = await db
    .select()
    .from(positions)
    .where(and(eq(positions.sessionId, sessionId), eq(positions.status, "OPEN")));

  const closed: Position[] = [];
  for (const pos of open) {
    const mark = map[pos.symbol];
    if (!mark) continue;
    const reason = shouldClose(pos, mark);
    if (reason) {
      await settlePosition(pos, mark, reason);
      closed.push(pos);
    }
  }
  return closed.length;
}

export async function getLivePositions(sessionId: string, prices?: Record<string, number>): Promise<LivePosition[]> {
  const map = prices ?? (await getCurrentPrices());
  const rows = await db
    .select()
    .from(positions)
    .where(eq(positions.sessionId, sessionId))
    .orderBy(desc(positions.openedAt))
    .limit(60);

  return rows.map((p) => {
    const markPrice = p.status === "OPEN" ? (map[p.symbol] ?? p.entryPrice) : (p.exitPrice ?? p.entryPrice);
    const computed = p.status === "OPEN" ? computePnl(p, markPrice) : { pnl: p.pnl, pnlPct: p.pnlPct };
    return {
      ...p,
      markPrice,
      livePnl: Number(computed.pnl.toFixed(4)),
      livePnlPct: Number(computed.pnlPct.toFixed(2)),
    };
  });
}

export async function openPosition(input: {
  sessionId: string;
  mode: "live" | "demo";
  symbol: string;
  side: "LONG" | "SHORT";
  margin: number;
  leverage: number;
  takeProfit?: number | null;
  stopLoss?: number | null;
  source?: string;
}) {
  const asset = ASSETS.find((a) => a.symbol === input.symbol);
  if (!asset) throw new Error("Unknown asset");
  if (input.side !== "LONG" && input.side !== "SHORT") throw new Error("Invalid side");
  const margin = Number(input.margin);
  const leverage = Number(input.leverage);
  if (!Number.isFinite(margin) || margin < 10) throw new Error("Minimum margin is $10");
  if (!Number.isInteger(leverage) || leverage < 1 || leverage > 20) throw new Error("Leverage must be 1x–20x");

  const prices = await getCurrentPrices();
  const entryPrice = prices[input.symbol];
  if (!entryPrice) throw new Error("Price unavailable");

  await settleOpenPositions(input.sessionId, prices);
  const wallet = await getWallet(input.sessionId, input.mode);
  if (wallet.balance < margin) {
    throw new Error(
      input.mode === "live"
        ? "Insufficient balance — deposit funds into your BEN Live Vault first"
        : "Insufficient demo balance — reset the Practice Arena to refill $100,000"
    );
  }

  const quantity = (margin * leverage) / entryPrice;
  const [created] = await db.transaction(async (tx) => {
    const inserted = await tx
      .insert(positions)
      .values({
        sessionId: input.sessionId,
        walletId: wallet.id,
        mode: input.mode,
        symbol: input.symbol,
        side: input.side,
        entryPrice,
        quantity,
        margin,
        leverage,
        takeProfit: input.takeProfit && input.takeProfit > 0 ? input.takeProfit : null,
        stopLoss: input.stopLoss && input.stopLoss > 0 ? input.stopLoss : null,
        status: "OPEN",
        source: input.source ?? "MANUAL",
      })
      .returning();

    await tx
      .update(wallets)
      .set({
        balance: Number((wallet.balance - margin).toFixed(4)),
        updatedAt: new Date(),
      })
      .where(eq(wallets.id, wallet.id));

    return inserted;
  });

  return created;
}

export async function closePositionById(sessionId: string, positionId: number) {
  const [pos] = await db
    .select()
    .from(positions)
    .where(and(eq(positions.id, positionId), eq(positions.sessionId, sessionId)));
  if (!pos) throw new Error("Position not found");
  if (pos.status !== "OPEN") throw new Error("Position is already closed");
  const prices = await getCurrentPrices();
  const mark = prices[pos.symbol] ?? pos.entryPrice;
  await settlePosition(pos, mark, "MANUAL");
  return { id: pos.id, exitPrice: mark };
}

export async function depositFunds(input: {
  sessionId: string;
  mode: "live" | "demo";
  amount: number;
  method: string;
}) {
  const amount = Number(input.amount);
  if (!Number.isFinite(amount) || amount < 10 || amount > 1_000_000) {
    throw new Error("Deposit amount must be between $10 and $1,000,000");
  }
  const wallet = await getWallet(input.sessionId, input.mode);
  await db.transaction(async (tx) => {
    await tx
      .update(wallets)
      .set({
        balance: Number((wallet.balance + amount).toFixed(4)),
        totalDeposited: Number((wallet.totalDeposited + amount).toFixed(4)),
        updatedAt: new Date(),
      })
      .where(eq(wallets.id, wallet.id));
    await tx.insert(deposits).values({
      sessionId: input.sessionId,
      walletId: wallet.id,
      mode: input.mode,
      amount,
      method: input.method,
      status: "SETTLED",
    });
  });
  return { balance: wallet.balance + amount };
}

export async function withdrawFunds(input: {
  sessionId: string;
  mode: "live" | "demo";
  amount: number;
}) {
  const amount = Number(input.amount);
  if (!Number.isFinite(amount) || amount < 10) throw new Error("Minimum withdrawal is $10");
  const prices = await getCurrentPrices();
  await settleOpenPositions(input.sessionId, prices);
  const wallet: Wallet = await getWallet(input.sessionId, input.mode);
  if (wallet.balance < amount) throw new Error("Insufficient available balance");
  await db.transaction(async (tx) => {
    await tx
      .update(wallets)
      .set({
        balance: Number((wallet.balance - amount).toFixed(4)),
        totalWithdrawn: Number((wallet.totalWithdrawn + amount).toFixed(4)),
        updatedAt: new Date(),
      })
      .where(eq(wallets.id, wallet.id));
    await tx.insert(deposits).values({
      sessionId: input.sessionId,
      walletId: wallet.id,
      mode: input.mode,
      amount: -amount,
      method: "VAULT WITHDRAWAL",
      status: "SETTLED",
    });
  });
  return { balance: wallet.balance - amount };
}

export async function resetDemoArena(sessionId: string) {
  const wallet = await getWallet(sessionId, "demo");
  await db.transaction(async (tx) => {
    await tx
      .update(positions)
      .set({ status: "CLOSED", closedAt: new Date() })
      .where(and(eq(positions.sessionId, sessionId), eq(positions.mode, "demo"), eq(positions.status, "OPEN")));
    await tx.delete(deposits).where(and(eq(deposits.sessionId, sessionId), eq(deposits.mode, "demo")));
    await tx
      .update(wallets)
      .set({
        balance: DEMO_STARTING_BALANCE,
        startingBalance: DEMO_STARTING_BALANCE,
        totalDeposited: DEMO_STARTING_BALANCE,
        totalWithdrawn: 0,
        realizedPnl: 0,
        updatedAt: new Date(),
      })
      .where(eq(wallets.id, wallet.id));
  });
  return { balance: DEMO_STARTING_BALANCE };
}
