import "server-only";
import { cookies } from "next/headers";
import { eq, and } from "drizzle-orm";
import { db } from "@/db";
import { wallets, type Wallet } from "@/db/schema";

export const SESSION_COOKIE = "ben_session";
export const DEMO_STARTING_BALANCE = 100_000;

export async function getSessionId(): Promise<string> {
  const store = await cookies();
  let sid = store.get(SESSION_COOKIE)?.value;
  if (!sid || sid.length < 8) {
    sid = crypto.randomUUID();
    store.set(SESSION_COOKIE, sid, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return sid;
}

export async function ensureWallets(sessionId: string): Promise<{ live: Wallet; demo: Wallet }> {
  await db
    .insert(wallets)
    .values([
      {
        sessionId,
        mode: "live",
        balance: 0,
        startingBalance: 0,
        totalDeposited: 0,
        totalWithdrawn: 0,
        realizedPnl: 0,
      },
      {
        sessionId,
        mode: "demo",
        balance: DEMO_STARTING_BALANCE,
        startingBalance: DEMO_STARTING_BALANCE,
        totalDeposited: DEMO_STARTING_BALANCE,
        totalWithdrawn: 0,
        realizedPnl: 0,
      },
    ])
    .onConflictDoNothing();

  const rows = await db
    .select()
    .from(wallets)
    .where(eq(wallets.sessionId, sessionId));

  const live = rows.find((w) => w.mode === "live");
  const demo = rows.find((w) => w.mode === "demo");
  if (!live || !demo) throw new Error("Wallet initialization failed");
  return { live, demo };
}

export async function getWallet(sessionId: string, mode: "live" | "demo"): Promise<Wallet> {
  const pair = await ensureWallets(sessionId);
  return mode === "demo" ? pair.demo : pair.live;
}

export async function updateWalletBalance(walletId: number, patch: Partial<Wallet>) {
  await db
    .update(wallets)
    .set({ ...patch, updatedAt: new Date() })
    .where(and(eq(wallets.id, walletId)));
}
