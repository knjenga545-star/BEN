"use client";

import { useEffect, useRef, useState } from "react";
import {
  Bot,
  BrainCircuit,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Send,
  Sparkles,
  Target,
  XCircle,
} from "lucide-react";
import { ConfidenceRing, PanelTitle, SignalBadge } from "@/components/visuals";
import type { AppCtx } from "@/components/view-types";
import { formatPrice, timeAgo } from "@/lib/format";
import type { BenReply } from "@/lib/types";

const PROMPTS = [
  "Which asset has the strongest signal right now?",
  "Analyze BTC live chart and give me a forecast",
  "How should I size risk and leverage?",
  "How are my open positions performing?",
  "Scan all markets for setups",
];

function parseMeta(meta: string | null): BenReply | null {
  if (!meta) return null;
  try {
    return JSON.parse(meta) as BenReply;
  } catch {
    return null;
  }
}

export function MindView({ ctx }: { ctx: AppCtx }) {
  const { chat, chatLoading, sendChat, ledger, selectSymbol, stageSignal } = ctx;
  const [input, setInput] = useState("");
  const [expanded, setExpanded] = useState<number | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat.length, chatLoading]);

  const lastBenMeta = [...chat].reverse().map((m) => parseMeta(m.meta)).find((m) => m?.focus);

  async function submit(text?: string) {
    const msg = (text ?? input).trim();
    if (!msg || chatLoading) return;
    setInput("");
    await sendChat(msg);
  }

  const stats = ledger?.stats;

  return (
    <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_400px]">
      {/* CHAT */}
      <div className="panel flex h-[690px] flex-col overflow-hidden">
        <PanelTitle
          eyebrow="Neural Conversational Link"
          title="Talk To BEN"
          right={
            <span className="chip !border-emerald-400/30 !text-emerald-300">
              <span className="mr-1 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" /> ONLINE
            </span>
          }
        />

        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
          {chat.length === 0 && (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <BrainCircuit className="mb-3 h-10 w-10 text-cyan-400/60 animate-float" />
              <div className="font-display text-sm font-bold tracking-[0.14em] text-slate-200">BEN NEURAL LINK READY</div>
              <p className="mt-2 max-w-md text-[11px] leading-relaxed text-slate-500">
                Ask about live trade graphs, RSI divergence, order flow, risk sizing, or your portfolio. Every answer is computed from live exchange data and your current positions.
              </p>
              <div className="mt-5 flex max-w-lg flex-wrap justify-center gap-2">
                {PROMPTS.slice(0, 3).map((p) => (
                  <button
                    key={p}
                    onClick={() => submit(p)}
                    className="ghost-btn rounded-lg px-3 py-1.5 font-mono-data text-[10px]"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          )}

          {chat.map((m) => {
            const meta = parseMeta(m.meta);
            const isBen = m.role === "ben";
            return (
              <div key={m.id} className={`flex gap-2.5 ${isBen ? "" : "flex-row-reverse"}`}>
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                    isBen
                      ? "border-cyan-400/40 bg-cyan-400/10 text-cyan-300"
                      : "border-violet-400/40 bg-violet-400/10 text-violet-300"
                  }`}
                >
                  {isBen ? <Bot className="h-4 w-4" /> : <Sparkles className="h-3.5 w-3.5" />}
                </div>
                <div className={`max-w-[82%] ${isBen ? "" : "text-right"}`}>
                  <div className={`mb-1 font-mono-data text-[9px] tracking-widest text-slate-500 ${isBen ? "" : "text-right"}`}>
                    {isBen ? "BEN // NEURAL ENGINE" : "OPERATOR"} · {timeAgo(m.createdAt)}
                  </div>
                  <div
                    className={`whitespace-pre-wrap rounded-xl border px-3.5 py-2.5 text-[11px] leading-relaxed ${
                      isBen
                        ? "border-cyan-400/15 bg-cyan-400/[0.04] text-slate-200 font-mono-data"
                        : "border-violet-400/20 bg-violet-400/[0.08] text-slate-100"
                    }`}
                  >
                    {m.content}
                  </div>
                  {meta?.actions && meta.actions.length > 0 && (
                    <div className={`mt-2 flex flex-wrap gap-1.5 ${isBen ? "" : "justify-end"}`}>
                      {meta.actions.map((a) => (
                        <button
                          key={a.label}
                          onClick={() => submit(a.intent)}
                          className="rounded-md border border-cyan-400/30 bg-cyan-400/[0.06] px-2 py-1 font-mono-data text-[9px] text-cyan-300 hover:bg-cyan-400/15"
                        >
                          {a.label} →
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          {chatLoading && (
            <div className="flex items-center gap-2 font-mono-data text-[10px] text-cyan-300">
              <span className="h-2 w-2 animate-ping rounded-full bg-cyan-400" /> BEN IS READING LIVE FEEDS...
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="border-t border-cyan-400/10 bg-black/30 px-4 py-3">
          <div className="mb-2 flex gap-1.5 overflow-x-auto">
            {PROMPTS.map((p) => (
              <button
                key={p}
                onClick={() => submit(p)}
                className="shrink-0 rounded-md border border-white/10 bg-white/[0.02] px-2 py-1 font-mono-data text-[9px] text-slate-400 hover:border-cyan-400/40 hover:text-cyan-200"
              >
                {p}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submit()}
              placeholder="Ask BEN about live charts, setups, risk or your portfolio..."
              className="input-holo flex-1 px-3 py-2 text-xs"
            />
            <button
              onClick={() => submit()}
              disabled={chatLoading || !input.trim()}
              className="btn-neon flex items-center gap-1.5 rounded-lg px-4 font-mono-data text-[10px] font-bold disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" /> TRANSMIT
            </button>
          </div>
        </div>
      </div>

      {/* RIGHT: FOCUS + SIGNAL LEDGER */}
      <div className="flex flex-col gap-3">
        {lastBenMeta?.focus && (
          <div className="panel panel-violet overflow-hidden">
            <PanelTitle eyebrow="Active Neural Focus" title={`${lastBenMeta.focus.symbol} Setup`} right={<SignalBadge signal={lastBenMeta.focus.signal as never} compact />} />
            <div className="grid grid-cols-3 gap-2 p-3 font-mono-data text-[10px]">
              <div><div className="label-xs">CONF</div><div className="text-cyan-300">{lastBenMeta.focus.confidence}%</div></div>
              <div><div className="label-xs">TARGET</div><div className="text-emerald-400">${formatPrice(lastBenMeta.focus.target, 4)}</div></div>
              <div><div className="label-xs">STOP</div><div className="text-rose-400">${formatPrice(lastBenMeta.focus.stop, 4)}</div></div>
            </div>
            <div className="flex gap-2 px-3 pb-3">
              <button
                onClick={() => {
                  selectSymbol(lastBenMeta.focus!.symbol, true);
                  stageSignal();
                }}
                className="btn-neon flex-1 rounded-lg py-2 font-mono-data text-[10px] font-bold"
              >
                STAGE IN TERMINAL
              </button>
            </div>
          </div>
        )}

        <div className="panel flex min-h-0 flex-1 flex-col overflow-hidden">
          <PanelTitle
            eyebrow="Self-Auditing Forecasts"
            title="Signal Accuracy Ledger"
            right={<span className="chip">{stats?.total ?? 0} LOGGED</span>}
          />
          <div className="flex items-center gap-3 border-b border-white/[0.05] px-4 py-3">
            <ConfidenceRing value={stats?.accuracy ?? 82} size={68} color="#00ffa3" />
            <div className="grid flex-1 grid-cols-3 gap-2 font-mono-data text-center">
              <div className="rounded border border-emerald-400/20 bg-emerald-400/[0.05] py-1.5">
                <div className="text-sm font-bold text-emerald-300">{stats?.hits ?? 0}</div>
                <div className="label-xs !text-[8px]">HIT</div>
              </div>
              <div className="rounded border border-rose-400/20 bg-rose-400/[0.05] py-1.5">
                <div className="text-sm font-bold text-rose-300">{stats?.misses ?? 0}</div>
                <div className="label-xs !text-[8px]">MISS</div>
              </div>
              <div className="rounded border border-amber-400/20 bg-amber-400/[0.05] py-1.5">
                <div className="text-sm font-bold text-amber-300">{stats?.avgConfidence ?? 0}%</div>
                <div className="label-xs !text-[8px]">AVG CONF</div>
              </div>
            </div>
          </div>

          <div className="max-h-[420px] flex-1 divide-y divide-white/[0.05] overflow-y-auto">
            {(ledger?.signals ?? []).length === 0 && (
              <div className="px-4 py-8 text-center font-mono-data text-[10px] text-slate-500">
                BEN is recording live forecasts as you browse the Terminal...
              </div>
            )}
            {(ledger?.signals ?? []).map((s) => {
              const dec = s.symbol === "BTC" || s.symbol === "ETH" ? 2 : s.symbol === "SOL" ? 3 : 5;
              const isOpen = expanded === s.id;
              return (
                <div key={s.id} className="px-3 py-2.5">
                  <button onClick={() => setExpanded(isOpen ? null : s.id)} className="flex w-full items-center justify-between gap-2 text-left">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-data text-[11px] font-bold text-white">{s.symbol}</span>
                      <SignalBadge signal={s.signal} compact />
                      <span className="font-mono-data text-[9px] text-cyan-300">{s.confidence}%</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {s.resolved ? (
                        s.outcome === "HIT" ? (
                          <span className="flex items-center gap-0.5 font-mono-data text-[9px] text-emerald-400"><CheckCircle2 className="h-3 w-3" /> HIT</span>
                        ) : (
                          <span className="flex items-center gap-0.5 font-mono-data text-[9px] text-rose-400"><XCircle className="h-3 w-3" /> MISS</span>
                        )
                      ) : (
                        <span className="chip !border-amber-400/30 !text-amber-300 !text-[8px]">PENDING</span>
                      )}
                      {isOpen ? <ChevronUp className="h-3 w-3 text-slate-500" /> : <ChevronDown className="h-3 w-3 text-slate-500" />}
                    </div>
                  </button>
                  <div className="mt-1 flex items-center justify-between font-mono-data text-[9px] text-slate-500">
                    <span>ENTRY ${formatPrice(s.price, dec)} → TP ${formatPrice(s.targetPrice, dec)} / SL ${formatPrice(s.stopPrice, dec)}</span>
                    <span>{timeAgo(s.createdAt)}</span>
                  </div>
                  {isOpen && (
                    <div className="mt-2 space-y-1 rounded-md border border-white/[0.06] bg-black/25 p-2">
                      {(s.rationale ?? []).map((r, i) => (
                        <div key={i} className="font-mono-data text-[9px] leading-relaxed text-slate-400">• {r}</div>
                      ))}
                      <button
                        onClick={() => selectSymbol(s.symbol, true)}
                        className="mt-1.5 flex items-center gap-1 font-mono-data text-[9px] text-cyan-300 hover:underline"
                      >
                        <Target className="h-3 w-3" /> Open {s.symbol} chart
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
