"use client";

import {
  Activity,
  ArrowRight,
  BookOpen,
  FlaskConical,
  RotateCcw,
  ShieldCheck,
  Target,
  Zap,
} from "lucide-react";
import { PanelTitle } from "@/components/visuals";
import type { AppCtx } from "@/components/view-types";
import { formatPrice, formatUsd, timeAgo } from "@/lib/format";

const SCENARIOS = [
  {
    id: "breakout",
    tag: "SCENARIO 01 · MOMENTUM",
    title: "Neural Breakout Long",
    desc: "Follow BEN's EMA alignment and positive order-flow delta with a controlled 3x long and model TP/SL.",
    side: "LONG" as const,
    leverage: 3,
    margin: 1000,
    tpOffset: 0.018,
    slOffset: 0.009,
    accent: "#00ffa3",
    icon: Zap,
  },
  {
    id: "reversal",
    tag: "SCENARIO 02 · MEAN REVERSION",
    title: "Overbought Flow Fade",
    desc: "Practice shorting when RSI cools from extremes and the live trade tape flips sell-dominant.",
    side: "SHORT" as const,
    leverage: 2,
    margin: 1000,
    tpOffset: 0.012,
    slOffset: 0.007,
    accent: "#ff3d71",
    icon: Activity,
  },
  {
    id: "compression",
    tag: "SCENARIO 03 · VOLATILITY",
    title: "Bollinger Squeeze Scalp",
    desc: "Tight ATR regime drill: small notional, quick target, disciplined stop before expansion.",
    side: "LONG" as const,
    leverage: 5,
    margin: 500,
    tpOffset: 0.008,
    slOffset: 0.004,
    accent: "#a855f7",
    icon: Target,
  },
  {
    id: "discipline",
    tag: "SCENARIO 04 · RISK CAPITAL",
    title: "2% Risk Discipline Drill",
    desc: "No leverage. Size margin strictly against BEN's ATR stop so a loss never exceeds 2% of equity.",
    side: "LONG" as const,
    leverage: 1,
    margin: 2000,
    tpOffset: 0.015,
    slOffset: 0.01,
    accent: "#00f0ff",
    icon: ShieldCheck,
  },
];

const PROTOCOLS = [
  {
    n: "01",
    title: "Read the Tape, Not Just the Candle",
    body: "Candles tell you what happened. BEN's live trade tape tells you who is aggressive right now. Positive order-flow delta with rising volume confirms breakouts; negative delta on green candles warns of exhaustion.",
  },
  {
    n: "02",
    title: "Let ATR Set Your Stop",
    body: "Never place a stop closer than 1× ATR(14) on the active timeframe. ATR adapts to volatility automatically so noise doesn't liquidate a fundamentally correct thesis.",
  },
  {
    n: "03",
    title: "Leverage Is a Volatility Multiplier",
    body: "At 10x, a 10% adverse move wipes your margin. BEN reduces suggested leverage when Bollinger width expands. Start at 1–3x in the Practice Arena until your win rate stabilizes.",
  },
  {
    n: "04",
    title: "Review the Signal Ledger",
    body: "Every BEN forecast is timestamped and resolved HIT or MISS when live price reaches target or stop. Audit your conviction against the model's rolling accuracy in BEN MIND.",
  },
];

export function PracticeView({ ctx }: { ctx: AppCtx }) {
  const { wallets, positions, setMode, setTab, stageScenario, resetDemo, overview } = ctx;
  const demo = wallets?.demo;
  const demoPositions = positions.filter((p) => p.mode === "demo");
  const opens = demoPositions.filter((p) => p.status === "OPEN");
  const closed = demoPositions.filter((p) => p.status !== "OPEN");
  const unrealized = opens.reduce((s, p) => s + p.livePnl, 0);
  const realized = demo?.realizedPnl ?? 0;
  const equity = (demo?.balance ?? 100_000) + unrealized;
  const wins = closed.filter((p) => p.pnl > 0).length;
  const winRate = closed.length ? Math.round((wins / closed.length) * 100) : 0;

  // build equity curve from chronological closed trades
  const chrono = [...closed].reverse();
  const points = [
    100_000,
    ...chrono.map((p, i) =>
      100_000 + chrono.slice(0, i + 1).reduce((s, c) => s + c.pnl, 0)
    ),
    equity,
  ];
  const w = 680;
  const h = 130;
  const min = Math.min(...points, 100_000) * 0.999;
  const max = Math.max(...points, 100_000) * 1.001;
  const range = max - min || 1;
  const path = points
    .map((v, i) => `${i === 0 ? "M" : "L"} ${((i / Math.max(1, points.length - 1)) * w).toFixed(1)} ${(h - ((v - min) / range) * h).toFixed(1)}`)
    .join(" ");
  const baseY = h - ((100_000 - min) / range) * h;

  return (
    <div className="space-y-3">
      {/* HERO */}
      <div className="panel panel-violet relative overflow-hidden p-5">
        <div className="pointer-events-none absolute inset-0 holo-bg opacity-60" />
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-violet-500/20 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="mb-1.5 flex items-center gap-2">
              <span className="chip !border-violet-400/40 !text-violet-300"><FlaskConical className="mr-1 inline h-3 w-3" /> SANDBOX MODE</span>
              <span className="chip !border-emerald-400/30 !text-emerald-300">ZERO RISK · LIVE PRICES</span>
            </div>
            <h1 className="font-display text-2xl font-extrabold tracking-[0.12em] text-white md:text-3xl">
              PRACTICE <span className="neon-violet">ARENA</span>
            </h1>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-400">
              Train with $100,000 in paper capital against real live exchange prices. Load BEN&apos;s guided scenarios, test leverage and stop placement, then carry your edge into the funded simulation vault.
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <div className="text-right">
              <div className="label-xs">Paper Equity</div>
              <div className="font-mono-data text-2xl font-bold neon-violet">${formatPrice(equity, 2)}</div>
            </div>
            <button onClick={resetDemo} className="ghost-btn flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono-data text-[10px]">
              <RotateCcw className="h-3 w-3" /> RESET $100,000
            </button>
          </div>
        </div>
      </div>

      {/* METRICS */}
      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-6">
        {[
          { label: "PAPER EQUITY", val: `$${formatPrice(equity, 0)}`, cls: "text-violet-300" },
          { label: "AVAILABLE", val: `$${formatPrice(demo?.balance ?? 0, 0)}`, cls: "text-white" },
          { label: "FLOATING PNL", val: formatUsd(unrealized), cls: unrealized >= 0 ? "text-emerald-400" : "text-rose-400" },
          { label: "REALIZED PNL", val: formatUsd(realized), cls: realized >= 0 ? "text-emerald-400" : "text-rose-400" },
          { label: "WIN RATE", val: `${winRate}%`, cls: "text-cyan-300" },
          { label: "CLOSED TRADES", val: String(closed.length), cls: "text-amber-300" },
        ].map((m) => (
          <div key={m.label} className="panel px-3 py-3">
            <div className="label-xs">{m.label}</div>
            <div className={`mt-1 font-mono-data text-lg font-bold ${m.cls}`}>{m.val}</div>
          </div>
        ))}
      </div>

      {/* EQUITY CURVE + PROTOCOLS */}
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="panel overflow-hidden">
          <PanelTitle eyebrow="Performance Analytics" title="Paper Equity Curve" right={<span className="chip">BASE $100,000</span>} />
          <div className="p-4">
            <svg viewBox={`0 0 ${w} ${h}`} className="h-[130px] w-full" preserveAspectRatio="none">
              <defs>
                <linearGradient id="eqFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#a855f7" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
                </linearGradient>
              </defs>
              <line x1="0" x2={w} y1={baseY} y2={baseY} stroke="rgba(0,240,255,0.25)" strokeDasharray="4 4" />
              <polygon points={`0,${h} ${path} ${w},${h}`} fill="url(#eqFill)" />
              <path d={path} fill="none" stroke="#c084fc" strokeWidth="2" strokeLinejoin="round" />
            </svg>
            <div className="mt-2 flex items-center justify-between font-mono-data text-[10px] text-slate-500">
              <span>SESSION START</span>
              <span className="text-violet-300">EQUITY DELTA {formatUsd(equity - 100_000)}</span>
              <span>NOW</span>
            </div>
          </div>
        </div>

        <div className="panel overflow-hidden">
          <PanelTitle eyebrow="Guided Drills" title="Load a BEN Scenario" />
          <div className="space-y-2 p-3">
            {SCENARIOS.map((s) => (
              <button
                key={s.id}
                onClick={() => {
                  setMode("demo");
                  stageScenario({
                    symbol: overview?.items[0]?.symbol ?? "BTC",
                    side: s.side,
                    leverage: s.leverage,
                    margin: s.margin,
                    tpOffset: s.tpOffset,
                    slOffset: s.slOffset,
                    label: s.title,
                  });
                  setTab("terminal");
                }}
                className="group flex w-full items-center gap-2.5 rounded-lg border border-white/[0.06] bg-white/[0.02] p-2.5 text-left transition hover:border-violet-400/40 hover:bg-violet-400/[0.06]"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg" style={{ background: `${s.accent}18`, color: s.accent }}>
                  <s.icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-mono-data text-[8px] tracking-wider" style={{ color: s.accent }}>{s.tag}</div>
                  <div className="text-[11px] font-semibold text-slate-100">{s.title}</div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-violet-300" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* SCENARIO EXPLAINER + PROTOCOLS */}
      <div className="panel overflow-hidden">
        <PanelTitle eyebrow="BEN Academy" title="Neural Trading Protocols" right={<BookOpen className="mr-3 h-3.5 w-3.5 text-violet-300" />} />
        <div className="grid gap-2.5 p-3 md:grid-cols-2 xl:grid-cols-4">
          {PROTOCOLS.map((p) => (
            <div key={p.n} className="rounded-lg border border-white/[0.06] bg-black/25 p-3">
              <div className="flex items-center gap-2">
                <span className="font-display text-sm font-bold neon-violet">{p.n}</span>
                <span className="font-mono-data text-[9px] text-cyan-400">PROTOCOL</span>
              </div>
              <div className="mt-1.5 text-[12px] font-semibold text-slate-100">{p.title}</div>
              <p className="mt-1 text-[10px] leading-relaxed text-slate-400">{p.body}</p>
            </div>
          ))}
        </div>
      </div>

      {/* PRACTICE TRADE LOG */}
      <div className="panel overflow-hidden">
        <PanelTitle eyebrow="Sandbox History" title="Practice Execution Log" right={<span className="chip">{demoPositions.length} RECORDS</span>} />
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono-data text-[10px]">
            <thead className="border-b border-cyan-400/10 text-slate-500">
              <tr>
                <th className="px-4 py-2">ASSET</th>
                <th className="px-2 py-2">SIDE</th>
                <th className="px-2 py-2">ENTRY</th>
                <th className="px-2 py-2">MARK / EXIT</th>
                <th className="px-2 py-2">MARGIN</th>
                <th className="px-2 py-2">PNL</th>
                <th className="px-2 py-2">STATUS</th>
                <th className="px-2 py-2">TIME</th>
                <th className="px-4 py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {demoPositions.length === 0 && (
                <tr><td colSpan={9} className="px-4 py-8 text-center text-slate-500">Load a scenario above or open a paper trade in the Terminal to begin training.</td></tr>
              )}
              {demoPositions.slice(0, 20).map((p) => (
                <tr key={p.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-2 font-bold text-white">{p.symbol}</td>
                  <td className={`px-2 py-2 ${p.side === "LONG" ? "text-emerald-400" : "text-rose-400"}`}>{p.side} {p.leverage}x</td>
                  <td className="px-2 py-2 text-slate-300">${formatPrice(p.entryPrice, 4)}</td>
                  <td className="px-2 py-2 text-slate-300">${formatPrice(p.markPrice, 4)}</td>
                  <td className="px-2 py-2 text-slate-300">${formatPrice(p.margin, 2)}</td>
                  <td className={`px-2 py-2 font-bold ${p.livePnl >= 0 ? "text-emerald-400" : "text-rose-400"}`}>{formatUsd(p.livePnl)}</td>
                  <td className="px-2 py-2">
                    <span className={`chip ${p.status === "OPEN" ? "!border-cyan-400/40 !text-cyan-300" : ""}`}>{p.status}</span>
                  </td>
                  <td className="px-2 py-2 text-slate-500">{timeAgo(p.openedAt)}</td>
                  <td className="px-4 py-2 text-right">
                    {p.status === "OPEN" && (
                      <button onClick={() => ctx.closePosition(p.id)} className="rounded border border-white/15 px-2 py-0.5 text-[9px] text-slate-300 hover:border-rose-400/50 hover:text-rose-300">
                        CLOSE
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
