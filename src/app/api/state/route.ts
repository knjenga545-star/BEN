import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { deposits } from "@/db/schema";
import { getSessionId, ensureWallets } from "@/lib/session";
import { getLivePositions, settleOpenPositions } from "@/lib/trading";
import { getSignalLedger } from "@/lib/ben-brain";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const sessionId = await getSessionId();
    await ensureWallets(sessionId);
    await settleOpenPositions(sessionId);
    const [wallets, positions, depositRows, ledger] = await Promise.all([
      ensureWallets(sessionId),
      getLivePositions(sessionId),
      db.select().from(deposits).where(eq(deposits.sessionId, sessionId)).orderBy(desc(deposits.createdAt)).limit(30),
      getSignalLedger(8),
    ]);
    return NextResponse.json({
      wallets,
      positions,
      deposits: depositRows,
      stats: ledger.stats,
      serverTime: Date.now(),
    });
  } catch (err) {
    console.error("state error", err);
    return NextResponse.json({ error: "State unavailable" }, { status: 500 });
  }
}
