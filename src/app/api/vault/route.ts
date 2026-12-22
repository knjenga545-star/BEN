import { NextRequest, NextResponse } from "next/server";
import { getSessionId } from "@/lib/session";
import { depositFunds, withdrawFunds } from "@/lib/trading";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const sessionId = await getSessionId();
    const mode = body.mode === "demo" ? "demo" : "live";
    const amount = Number(body.amount);

    if (body.action === "withdraw") {
      const result = await withdrawFunds({ sessionId, mode, amount });
      return NextResponse.json({ ok: true, ...result });
    }

    const method = typeof body.method === "string" ? body.method.slice(0, 40) : "QUANTUM CREDIT RAIL";
    const result = await depositFunds({ sessionId, mode, amount, method });
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Vault operation failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
