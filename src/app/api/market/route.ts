import { NextRequest, NextResponse } from "next/server";
import { ASSETS, TIMEFRAMES, getMarketAnalysis } from "@/lib/market";
import { maybeRecordSignal } from "@/lib/ben-brain";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const product = searchParams.get("product") ?? "BTC-USD";
    const tf = Number(searchParams.get("tf") ?? 900);
    const validProduct = ASSETS.some((a) => a.product === product) ? product : "BTC-USD";
    const granularity = TIMEFRAMES.some((t) => t.seconds === tf) ? tf : 900;

    const { snapshot, prediction } = await getMarketAnalysis(validProduct, granularity);
    await maybeRecordSignal(validProduct, prediction);
    return NextResponse.json({ snapshot, prediction });
  } catch (err) {
    console.error("market error", err);
    return NextResponse.json({ error: "Market feed unavailable" }, { status: 500 });
  }
}
