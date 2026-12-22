import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { chatMessages } from "@/db/schema";
import { getSessionId } from "@/lib/session";
import { askBen } from "@/lib/ben-brain";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const content = String(body.content ?? "").trim().slice(0, 800);
    if (!content) return NextResponse.json({ error: "Empty message" }, { status: 400 });
    const sessionId = await getSessionId();
    const mode = body.mode === "demo" ? "demo" : "live";

    await db.insert(chatMessages).values({ sessionId, role: "user", content });
    const reply = await askBen(content, sessionId, mode);
    const [saved] = await db
      .insert(chatMessages)
      .values({ sessionId, role: "ben", content: reply.content, meta: JSON.stringify(reply) })
      .returning();

    return NextResponse.json({ ok: true, reply, message: saved });
  } catch (err) {
    console.error("chat error", err);
    return NextResponse.json({ error: "BEN neural link interrupted" }, { status: 500 });
  }
}
