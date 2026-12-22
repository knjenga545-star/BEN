import { NextResponse } from "next/server";
import { getOverview } from "@/lib/market";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await getOverview());
  } catch (err) {
    console.error("overview error", err);
    return NextResponse.json({ error: "Overview unavailable" }, { status: 500 });
  }
}
