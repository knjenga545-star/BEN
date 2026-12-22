import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { chatMessages, deposits } from "@/db/schema";
import { getSessionId, ensureWallets } from "@/lib/session";
import { getOverview } from "@/lib/market";
import { getLivePositions, settleOpenPositions } from "@/lib/trading";
import { getSignalLedger } from "@/lib/ben-brain";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const sessionId = await getSessionId();
    await ensureWallets(sessionId);
    await settleOpenPositions(sessionId);
    const [wallets, positions, depositRows, overview, ledger, chat] = await Promise.all([
      ensureWallets(sessionId),
      getLivePositions(sessionId),
      db.select().from(deposits).where(eq(deposits.sessionId, sessionId)).orderBy(desc(deposits.createdAt)).limit(30),
      getOverview(),
      getSignalLedger(30),
      db.select().from(chatMessages).where(eq(chatMessages.sessionId, sessionId)).orderBy(desc(chatMessages.createdAt)).limit(40),
    ]);

    return NextResponse.json({
      sessionId,
      wallets,
      positions,
      deposits: depositRows,
      overview,
      ledger,
      chat: chat.reverse(),
      serverTime: Date.now(),
    });
  } catch (err) {
    console.error("bootstrap error", err);
    return NextResponse.json({ error: "Bootstrap failed" }, { status: 500 });
  }
}
