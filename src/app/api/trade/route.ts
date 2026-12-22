import { NextRequest, NextResponse } from "next/server";
import { getSessionId } from "@/lib/session";
import { openPosition, closePositionById, resetDemoArena } from "@/lib/trading";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const sessionId = await getSessionId();

    if (body.action === "reset_demo") {
      const result = await resetDemoArena(sessionId);
      return NextResponse.json({ ok: true, ...result });
    }

    if (body.action === "close") {
      const result = await closePositionById(sessionId, Number(body.positionId));
      return NextResponse.json({ ok: true, ...result });
    }

    if (body.action === "open") {
      const created = await openPosition({
        sessionId,
        mode: body.mode === "demo" ? "demo" : "live",
        symbol: String(body.symbol ?? "BTC"),
        side: body.side === "SHORT" ? "SHORT" : "LONG",
        margin: Number(body.margin),
        leverage: Number(body.leverage ?? 1),
        takeProfit: body.takeProfit ? Number(body.takeProfit) : null,
        stopLoss: body.stopLoss ? Number(body.stopLoss) : null,
        source: typeof body.source === "string" ? body.source.slice(0, 30) : "MANUAL",
      });
      return NextResponse.json({ ok: true, position: created });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Trade execution failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
