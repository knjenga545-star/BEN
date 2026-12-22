import { NextRequest, NextResponse } from "next/server";
import { getSignalLedger, recordSignal } from "@/lib/ben-brain";
import { ASSETS, getMarketAnalysis } from "@/lib/market";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await getSignalLedger(60));
  } catch (err) {
    console.error("signals error", err);
    return NextResponse.json({ error: "Signal ledger unavailable" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const product = ASSETS.some((a) => a.product === body.product) ? body.product : "BTC-USD";
    const { prediction } = await getMarketAnalysis(product, 900);
    await recordSignal(product, prediction);
    return NextResponse.json({ ok: true, prediction });
  } catch (err) {
    console.error("signal generate error", err);
    return NextResponse.json({ error: "Signal generation failed" }, { status: 500 });
  }
}
