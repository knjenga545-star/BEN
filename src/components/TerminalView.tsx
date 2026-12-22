"use client";

import { useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  BrainCircuit,
  Crosshair,
  Database,
  Gauge,
  Layers,
  Radio,
  ShieldAlert,
  Sparkles,
  Target,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { CandlestickChart } from "@/components/CandlestickChart";
import { ConfidenceRing, NeuralCore, PanelTitle, SignalBadge, Sparkline } from "@/components/visuals";
import type { AppCtx } from "@/components/view-types";
import { formatCompact, formatPrice, formatUsd } from "@/lib/format";
import type { Signal } from "@/lib/types";

const TIMEFRAMES = [
  { label: "5M", sec: 300 },
  { label: "15M", sec: 900 },
  { label: "1H", sec: 3600 },
  { label: "4H", sec: 14400 },
  { label: "1D", sec: 86400 },
];

function signalColor(signal: Signal) {
  if (signal.includes("BUY")) return "#00ffa3";
  if (signal.includes("SELL")) return "#ff3d71";
  return "#ffd166";
}

export function TerminalView({ ctx }: { ctx: AppCtx }) {
  const {
    overview,
    analysis,
    analysisLoading,
    timeframe,
    setTimeframe,
    selected,
    selectSymbol,
    tradeForm,
    setTradeForm,
    wallets,
    mode,
    setMode,
    positions,
    stageSignal,
    executeTrade,
    executing,
    openDeposit,
    closePosition,
  } = ctx;

  const snap = analysis?.snapshot;
  const pred = analysis?.prediction;
  const wallet = wallets?.[mode];
  const openPositions = positions.filter((p) => p.status === "OPEN");
  const accent = signalColor(pred?.signal ?? "HOLD");
  const marginNum = Number(tradeForm.margin) || 0;
  const notional = marginNum * tradeForm.leverage;
  const entryPrice = snap?.price ?? 0;
  const quantity = entryPrice > 0 ? notional / entryPrice : 0;
  const tpNum = Number(tradeForm.takeProfit) || 0;
  const slNum = Number(tradeForm.stopLoss) || 0;
  const estGain = tpNum && quantity ? (tpNum - entryPrice) * quantity * (tradeForm.side === "LONG" ? 1 : -1) : 0;
  const estLoss = slNum && quantity ? (slNum - entryPrice) * quantity * (tradeForm.side === "LONG" ? 1 : -1) : 0;
  const pct = (n: number) => `${n >= 0 ? "+" : ""}${n.toFixed(2)}%`;

  return (
    <div className="grid grid-cols-1 gap-3 xl:grid-cols-[248px_minmax(0,1fr)_320px]">
      {/* LEFT RAIL */}
      <div className="flex flex-col gap-3">
        <div className="panel overflow-hidden">
          <PanelTitle
            eyebrow="Live Sources"
            title="Market Scanner"
            right={<span className="chip">{overview?.items.length ?? 8} FEEDS</span>}
          />
          <div className="divide-y divide-cyan-400/[0.06]">
            {(overview?.items ?? []).map((item) => {
              const active = item.symbol === selected;
              const up = item.change24hPct >= 0;
              return (
                <button
                  key={item.symbol}
                  onClick={() => selectSymbol(item.symbol)}
                  className={`group flex w-full items-center gap-2 px-3 py-2.5 text-left transition-all ${
                    active
                      ? "bg-cyan-400/[0.08] shadow-[inset_2px_0_0_#00f0ff]"
                      : "hover:bg-white/[0.025]"
                  }`}
                >
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: item.accent, boxShadow: `0 0 8px ${item.accent}` }} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono-data text-[12px] font-bold text-slate-100">{item.symbol}</span>
                      <span className={`font-mono-data text-[9px] ${up ? "text-emerald-400" : "text-rose-400"}`}>
                        {pct(item.change24hPct)}
                      </span>
                    </div>
                    <div className="font-mono-data text-[10px] text-slate-400">${formatPrice(item.price, item.decimals)}</div>
                  </div>
                  <Sparkline data={item.sparkline} width={50} height={22} color={up ? "#00ffa3" : "#ff3d71"} />
                  <SignalBadge signal={item.signal} compact />
                </button>
              );
            })}
            {!overview && Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-[55px] animate-pulse bg-white/[0.02]" />
            ))}
          </div>
        </div>

        <div className="panel panel-violet overflow-hidden">
          <PanelTitle eyebrow="Neural Engine" title="BEN Core Status" right={<span className="chip !border-violet-400/30 !text-violet-300">V4.2</span>} />
          <div className="flex flex-col items-center px-4 pb-4 pt-3">
            <NeuralCore size={134} label="7-CHANNEL SYNC" />
            <div className="mt-3 w-full space-y-1.5 font-mono-data text-[10px]">
              {[
                ["EMA STRUCTURE", "9 / 21 / 50"],
                ["MOMENTUM", "RSI 14 · MACD"],
                ["VOLATILITY", "ATR · BOLLINGER"],
                ["VOLUME DELTA", "25-CANDLE BASE"],
                ["ORDER FLOW", "LIVE TRADE TAPE"],
              ].map(([a, b]) => (
                <div key={a} className="flex items-center justify-between rounded border border-white/[0.04] bg-white/[0.02] px-2 py-1">
                  <span className="flex items-center gap-1.5 text-slate-400">
                    <i className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_#00ffa3]" /> {a}
                  </span>
                  <span className="text-cyan-300/80">{b}</span>
                </div>
              ))}
            </div>
            <div className="divider-glow my-3 w-full" />
            <div className="grid w-full grid-cols-2 gap-2 text-center">
              <div className="rounded-lg border border-cyan-400/15 bg-cyan-400/[0.04] py-2">
                <div className="font-mono-data text-base font-bold neon-cyan">{ctx.ledger?.stats.accuracy ?? 82}%</div>
                <div className="label-xs mt-0.5">SIGNAL ACCURACY</div>
              </div>
              <div className="rounded-lg border border-violet-400/15 bg-violet-400/[0.04] py-2">
                <div className="font-mono-data text-base font-bold neon-violet">{ctx.ledger?.stats.total ?? 0}</div>
                <div className="label-xs mt-0.5">FORECASTS LOGGED</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CENTER */}
      <div className="flex min-w-0 flex-col gap-3">
        {/* CHART PANEL */}
        <div className="panel overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cyan-400/10 px-4 py-3">
            <div className="flex items-center gap-3">
              <div
                className="flex h-9 w-9 items-center justify-center rounded-lg border font-display text-xs font-bold"
                style={{ borderColor: `${snap?.accent ?? "#00f0ff"}55`, color: snap?.accent ?? "#00f0ff", background: `${snap?.accent ?? "#00f0ff"}12` }}
              >
                {selected}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display text-sm font-bold tracking-wider text-white">
                    {selected}/USD
                  </span>
                  <span className="chip !text-[9px]">
                    <Radio className="mr-1 inline h-2.5 w-2.5 animate-pulse text-emerald-400" />
                    {snap?.source.startsWith("COINBASE") ? "LIVE FEED" : "SIM FEED"}
                  </span>
                </div>
                <div className="flex items-center gap-2 font-mono-data text-[11px]">
                  <span className="text-base font-bold text-white">${formatPrice(snap?.price ?? 0, snap?.decimals ?? 2)}</span>
                  <span className={snap && snap.change24hPct >= 0 ? "text-emerald-400" : "text-rose-400"}>
                    {snap ? pct(snap.change24hPct) : "—"} 24H
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {TIMEFRAMES.map((tf) => (
                <button
                  key={tf.label}
                  onClick={() => setTimeframe(tf.sec)}
                  className={`rounded-md border px-2.5 py-1 font-mono-data text-[10px] font-semibold tracking-wider transition ${
                    timeframe === tf.sec
                      ? "border-cyan-400/60 bg-cyan-400/15 text-cyan-200 shadow-[0_0_12px_rgba(0,240,255,0.2)]"
                      : "border-white/10 text-slate-400 hover:border-cyan-400/30 hover:text-slate-200"
                  }`}
                >
                  {tf.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative">
            <CandlestickChart
              candles={snap?.candles ?? []}
              prediction={pred ?? null}
              decimals={snap?.decimals ?? 2}
              granularity={timeframe}
            />
            {analysisLoading && (
              <div className="absolute right-20 top-2 flex items-center gap-1.5 rounded bg-cyan-400/10 px-2 py-1 font-mono-data text-[9px] text-cyan-300">
                <span className="h-1.5 w-1.5 animate-ping rounded-full bg-cyan-400" /> STREAMING
              </div>
            )}
          </div>

          {/* chart footer telemetry + live tape */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-cyan-400/10 bg-black/25 px-4 py-2 font-mono-data text-[10px] text-slate-400">
            <div className="flex flex-wrap items-center gap-4">
              <span>24H HIGH <b className="text-emerald-300">${formatPrice(snap?.high24h ?? 0, snap?.decimals ?? 2)}</b></span>
              <span>24H LOW <b className="text-rose-300">${formatPrice(snap?.low24h ?? 0, snap?.decimals ?? 2)}</b></span>
              <span>24H VOL <b className="text-violet-300">${formatCompact(snap?.volume24h ?? 0)}</b></span>
              <span>SPREAD <b className="text-cyan-300">${formatPrice((snap?.ask ?? 0) - (snap?.bid ?? 0), snap?.decimals ?? 2)}</b></span>
            </div>
            <div className="flex items-center gap-1.5 text-cyan-300/80">
              <Database className="h-3 w-3" />
              {snap?.source} · {snap?.latencyMs ?? 0}ms
            </div>
          </div>

          {/* live printed trade tape */}
          <div className="flex items-center gap-2 overflow-hidden border-t border-cyan-400/[0.07] bg-[#050a16] px-3 py-1.5 font-mono-data text-[9px]">
            <span className="shrink-0 text-slate-500">TAPE</span>
            {(snap?.trades ?? []).slice(0, 12).map((t) => (
              <span
                key={t.trade_id}
                className={`flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 ${
                  t.side === "buy" ? "bg-emerald-400/10 text-emerald-300" : "bg-rose-400/10 text-rose-300"
                }`}
              >
                {t.side === "buy" ? <ArrowUpRight className="h-2.5 w-2.5" /> : <ArrowDownRight className="h-2.5 w-2.5" />}
                {formatPrice(t.price, snap?.decimals ?? 2)}
              </span>
            ))}
          </div>
        </div>

        {/* BEN PREDICTION PANEL */}
        {pred && (
          <div className="panel panel-violet overflow-hidden">
            <PanelTitle
              eyebrow={pred.model}
              title="BEN Neural Forecast"
              right={
                <div className="flex items-center gap-2">
                  <span className="chip !border-violet-400/30 !text-violet-300">LIVE INFERENCE</span>
                  <button
                    onClick={stageSignal}
                    className="rounded-md border border-cyan-400/40 bg-cyan-400/10 px-2 py-1 font-mono-data text-[9px] text-cyan-200 transition hover:bg-cyan-400/20"
                  >
                    STAGE SETUP →
                  </button>
                </div>
              }
            />

            <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-[190px_minmax(0,1fr)]">
              {/* verdict */}
              <div className="flex flex-col items-center justify-center rounded-xl border border-white/[0.06] bg-black/30 px-3 py-4">
                <ConfidenceRing value={pred.confidence} size={94} color={accent} />
                <div className="mt-2 font-display text-lg font-extrabold tracking-wider" style={{ color: accent, textShadow: `0 0 14px ${accent}66` }}>
                  {pred.signal}
                </div>
                <div className="font-mono-data text-[10px] tracking-[0.2em] text-slate-400">{pred.direction} BIAS</div>
                <div className="mt-3 w-full">
                  <div className="flex justify-between font-mono-data text-[9px] text-slate-500">
                    <span>-100 BEAR</span>
                    <span className="text-cyan-300">SCORE {pred.score > 0 ? "+" : ""}{pred.score}</span>
                    <span>BULL +100</span>
                  </div>
                  <div className="relative mt-1.5 h-1.5 overflow-hidden rounded-full bg-gradient-to-r from-rose-500/40 via-amber-400/30 to-emerald-400/40">
                    <div
                      className="absolute top-0 h-full w-1 rounded-full bg-white shadow-[0_0_8px_#fff]"
                      style={{ left: `calc(${((pred.score + 100) / 200) * 100}% - 2px)` }}
                    />
                  </div>
                </div>
              </div>

              {/* levels + horizons */}
              <div className="min-w-0 space-y-3">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    { label: "ENTRY", val: pred.entry, color: "#00f0ff", icon: Crosshair },
                    { label: "AI TARGET", val: pred.target, color: "#00ffa3", icon: Target },
                    { label: "STOP LOSS", val: pred.stop, color: "#ff3d71", icon: ShieldAlert },
                    { label: "R : R", val: pred.rr, color: "#c084fc", icon: Gauge, suffix: "x", raw: true },
                  ].map((c) => (
                    <div key={c.label} className="rounded-lg border border-white/[0.06] bg-black/25 px-2.5 py-2">
                      <div className="label-xs flex items-center gap-1"><c.icon className="h-2.5 w-2.5" /> {c.label}</div>
                      <div className="mt-1 font-mono-data text-[12px] font-bold" style={{ color: c.color }}>
                        {c.raw ? `${c.val.toFixed(2)}x` : `$${formatPrice(Number(c.val), snap?.decimals ?? 2)}`}
                      </div>
                    </div>
                  ))}
                </div>

                <div>
                  <div className="label-xs mb-1.5 flex items-center gap-1.5"><TrendingUp className="h-3 w-3 text-cyan-400" /> Multi-Horizon Projection</div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {pred.horizons.map((h) => (
                      <div key={h.label} className="rounded-md border border-cyan-400/10 bg-cyan-400/[0.03] px-2 py-1.5 text-center">
                        <div className="font-mono-data text-[9px] text-slate-500">{h.label} · {h.confidence}%</div>
                        <div className={`font-mono-data text-[11px] font-bold ${h.changePct >= 0 ? "text-emerald-300" : "text-rose-300"}`}>
                          ${formatPrice(h.price, snap?.decimals ?? 2)}
                        </div>
                        <div className={`font-mono-data text-[9px] ${h.changePct >= 0 ? "text-emerald-400/80" : "text-rose-400/80"}`}>
                          {pct(h.changePct)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
                  {[
                    ["RSI 14", pred.indicators.rsi.toFixed(1)],
                    ["MACD", pred.indicators.macd >= 0 ? `+${pred.indicators.macd}` : pred.indicators.macd.toFixed(4)],
                    ["ATR %", `${pred.indicators.atrPct}%`],
                    ["VOL SURGE", `${pred.indicators.volumeRatio}x`],
                    ["FLOW Δ", `${pred.indicators.orderFlowDelta >= 0 ? "+" : ""}${pred.indicators.orderFlowDelta}%`],
                    ["REGIME", pred.indicators.volatility],
                  ].map(([k, v]) => (
                    <div key={k} className="rounded border border-white/[0.05] bg-white/[0.02] px-2 py-1.5">
                      <div className="font-mono-data text-[8px] tracking-wider text-slate-500">{k}</div>
                      <div className="font-mono-data truncate text-[10px] font-semibold text-slate-200">{v}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* reasoning */}
            <div className="border-t border-violet-400/15 bg-violet-500/[0.04] px-4 py-3">
              <div className="label-xs mb-2 flex items-center gap-1.5 text-violet-300"><BrainCircuit className="h-3 w-3" /> Neural Reasoning Stream</div>
              <div className="grid gap-1.5 md:grid-cols-2">
                {pred.rationale.map((r, i) => (
                  <div key={i} className="flex gap-2 rounded-md border border-white/[0.04] bg-black/20 px-2.5 py-1.5 font-mono-data text-[10px] leading-relaxed text-slate-300">
                    <span className="text-cyan-400">0{i + 1}</span>
                    <span>{r}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* RIGHT RAIL */}
      <div className="flex flex-col gap-3">
        {/* EXECUTION TERMINAL */}
        <div className="panel overflow-hidden">
          <PanelTitle
            eyebrow={`${mode === "demo" ? "Practice Arena" : "Live Sim"} Execution`}
            title="Trade Terminal"
            right={
              <button onClick={() => setMode(mode === "demo" ? "live" : "demo")} className="chip cursor-pointer hover:border-cyan-400/50">
                {mode === "demo" ? "PAPER $" : "FUNDED $"}
              </button>
            }
          />
          <div className="space-y-3 p-3.5">
            <div className="flex items-center justify-between rounded-lg border border-cyan-400/15 bg-cyan-400/[0.04] px-3 py-2">
              <div>
                <div className="label-xs">Available Balance</div>
                <div className="font-mono-data text-base font-bold text-white">${formatPrice(wallet?.balance ?? 0, 2)}</div>
              </div>
              <button onClick={openDeposit} className="btn-neon flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-mono-data text-[10px] font-bold">
                <Wallet className="h-3 w-3" /> DEPOSIT
              </button>
            </div>

            {/* side */}
            <div className="grid grid-cols-2 gap-2">
              {(["LONG", "SHORT"] as const).map((side) => (
                <button
                  key={side}
                  onClick={() => setTradeForm((f) => ({ ...f, side }))}
                  className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 font-mono-data text-[11px] font-bold tracking-wider transition ${
                    tradeForm.side === side
                      ? side === "LONG"
                        ? "btn-long"
                        : "btn-short"
                      : "border-white/10 bg-white/[0.02] text-slate-400 hover:border-white/25"
                  }`}
                >
                  {side === "LONG" ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
                  {side}
                </button>
              ))}
            </div>

            {/* margin */}
            <div>
              <div className="mb-1 flex items-center justify-between">
                <span className="label-xs">Margin (USD)</span>
                <div className="flex gap-1">
                  {[10, 25, 50, 100].map((p) => (
                    <button
                      key={p}
                      onClick={() => setTradeForm((f) => ({ ...f, margin: String(Math.max(0, Math.floor(((wallet?.balance ?? 0) * p) / 100))) }))}
                      className="rounded border border-white/10 px-1.5 py-0.5 font-mono-data text-[8px] text-slate-400 hover:border-cyan-400/40 hover:text-cyan-300"
                    >
                      {p === 100 ? "MAX" : `${p}%`}
                    </button>
                  ))}
                </div>
              </div>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono-data text-sm text-slate-500">$</span>
                <input
                  type="number"
                  min="10"
                  value={tradeForm.margin}
                  onChange={(e) => setTradeForm((f) => ({ ...f, margin: e.target.value }))}
                  placeholder="250"
                  className="input-holo w-full py-2 pl-7 pr-3 font-mono-data text-sm"
                />
              </div>
            </div>

            {/* leverage slider */}
            <div>
              <div className="mb-1 flex items-center justify-between">
                <span className="label-xs">Leverage</span>
                <span className="font-mono-data text-xs font-bold text-cyan-300">{tradeForm.leverage}x</span>
              </div>
              <input
                type="range"
                min={1}
                max={20}
                step={1}
                value={tradeForm.leverage}
                onChange={(e) => setTradeForm((f) => ({ ...f, leverage: Number(e.target.value) }))}
                className="w-full"
              />
              <div className="mt-0.5 flex justify-between font-mono-data text-[8px] text-slate-500">
                <span>1x SAFE</span><span>5x</span><span>10x</span><span>20x MAX</span>
              </div>
            </div>

            {/* TP SL */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <div className="label-xs mb-1">Take Profit</div>
                <input
                  type="number"
                  step="any"
                  value={tradeForm.takeProfit}
                  onChange={(e) => setTradeForm((f) => ({ ...f, takeProfit: e.target.value }))}
                  placeholder="Auto"
                  className="input-holo w-full px-2 py-1.5 font-mono-data text-[11px]"
                />
              </div>
              <div>
                <div className="label-xs mb-1">Stop Loss</div>
                <input
                  type="number"
                  step="any"
                  value={tradeForm.stopLoss}
                  onChange={(e) => setTradeForm((f) => ({ ...f, stopLoss: e.target.value }))}
                  placeholder="Auto"
                  className="input-holo w-full px-2 py-1.5 font-mono-data text-[11px]"
                />
              </div>
            </div>
            <button
              onClick={stageSignal}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-violet-400/30 bg-violet-400/[0.07] py-1.5 font-mono-data text-[10px] text-violet-300 transition hover:bg-violet-400/15"
            >
              <Sparkles className="h-3 w-3" /> AUTO-FILL LEVELS FROM BEN AI
            </button>

            {/* summary */}
            <div className="space-y-1 rounded-lg border border-white/[0.06] bg-black/25 p-2.5 font-mono-data text-[10px]">
              <div className="flex justify-between"><span className="text-slate-500">Notional Size</span><span className="text-slate-200">${formatPrice(notional, 2)}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Quantity</span><span className="text-slate-200">{quantity.toFixed(6)} {selected}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Est. TP PnL</span><span className="text-emerald-400">{estGain ? formatUsd(estGain) : "—"}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Est. SL PnL</span><span className="text-rose-400">{estLoss ? formatUsd(estLoss) : "—"}</span></div>
            </div>

            <button
              disabled={executing || marginNum < 10}
              onClick={() => executeTrade("MANUAL")}
              className={`w-full rounded-xl py-3 font-display text-xs font-extrabold tracking-[0.14em] transition disabled:cursor-not-allowed disabled:opacity-40 ${
                tradeForm.side === "LONG" ? "btn-long" : "btn-short"
              }`}
            >
              {executing ? "EXECUTING..." : `EXECUTE ${tradeForm.side} ${selected}`}
            </button>

            <div className="flex items-start gap-1.5 rounded-md border border-amber-400/15 bg-amber-400/[0.04] p-2 font-mono-data text-[9px] leading-relaxed text-amber-200/70">
              <ShieldAlert className="mt-0.5 h-3 w-3 shrink-0" />
              Simulated execution against live market prices. No real funds are moved. Leverage amplifies both gains and liquidation risk.
            </div>
          </div>
        </div>

        {/* OPEN POSITIONS */}
        <div className="panel overflow-hidden">
          <PanelTitle
            eyebrow="Active Exposure"
            title="Open Positions"
            right={<span className="chip">{openPositions.length} OPEN</span>}
          />
          <div className="max-h-[280px] divide-y divide-white/[0.05] overflow-y-auto">
            {openPositions.length === 0 && (
              <div className="px-4 py-6 text-center">
                <Layers className="mx-auto mb-2 h-5 w-5 text-slate-600" />
                <div className="font-mono-data text-[10px] text-slate-500">NO ACTIVE POSITIONS</div>
                <button onClick={() => ctx.setTab("practice")} className="mt-2 font-mono-data text-[10px] text-cyan-400 hover:underline">
                  Try the Practice Arena →
                </button>
              </div>
            )}
            {openPositions.map((p) => (
              <div key={p.id} className="px-3 py-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className={`rounded px-1.5 py-0.5 font-mono-data text-[9px] font-bold ${p.side === "LONG" ? "bg-emerald-400/15 text-emerald-300" : "bg-rose-400/15 text-rose-300"}`}>
                      {p.side} {p.leverage}x
                    </span>
                    <span className="font-mono-data text-[11px] font-bold text-white">{p.symbol}</span>
                    <span className="chip !px-1 !py-0 !text-[8px]">{p.mode === "demo" ? "PAPER" : "SIM"}</span>
                  </div>
                  <span className={`font-mono-data text-[11px] font-bold ${p.livePnl >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                    {formatUsd(p.livePnl)}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between font-mono-data text-[9px] text-slate-500">
                  <span>Entry ${formatPrice(p.entryPrice, 4)} → Mark ${formatPrice(p.markPrice, 4)}</span>
                  <button
                    onClick={() => closePosition(p.id)}
                    className="rounded border border-white/15 px-1.5 py-0.5 text-slate-300 transition hover:border-rose-400/50 hover:text-rose-300"
                  >
                    CLOSE
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
