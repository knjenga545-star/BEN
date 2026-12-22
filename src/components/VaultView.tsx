"use client";

import { useState } from "react";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  CreditCard,
  Landmark,
  Layers,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  Wallet,
  Zap,
} from "lucide-react";
import { PanelTitle } from "@/components/visuals";
import type { AppCtx, Mode } from "@/components/view-types";
import { formatPrice, formatUsd, timeAgo } from "@/lib/format";

const METHODS = [
  { id: "QUANTUM CREDIT RAIL", label: "Quantum Credit Rail", sub: "Instant · Simulated USD", icon: Zap, color: "#00f0ff" },
  { id: "USDC BRIDGE", label: "USDC Bridge", sub: "Layer-2 · Simulated", icon: Landmark, color: "#3b82f6" },
  { id: "BTC LIGHTNING", label: "BTC Lightning", sub: "Instant · Simulated", icon: Sparkles, color: "#f7931a" },
  { id: "NEURAL CARD", label: "Neural Card", sub: "Visa / Mastercard · Simulated", icon: CreditCard, color: "#a855f7" },
];

export function VaultView({ ctx }: { ctx: AppCtx }) {
  const { wallets, deposits, positions, mode, setMode, changeVault, openDeposit, closePosition, setTab } = ctx;
  const [action, setAction] = useState<"deposit" | "withdraw">("deposit");
  const [method, setMethod] = useState(METHODS[0].id);
  const [amount, setAmount] = useState("1000");
  const [busy, setBusy] = useState(false);

  const live = wallets?.live;
  const demo = wallets?.demo;
  const liveUnrealized = positions.filter((p) => p.mode === "live" && p.status === "OPEN").reduce((s, p) => s + p.livePnl, 0);
  const demoUnrealized = positions.filter((p) => p.mode === "demo" && p.status === "OPEN").reduce((s, p) => s + p.livePnl, 0);
  const activeWallet = wallets?.[mode];

  async function submit() {
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt < 10) {
      ctx.notify("Enter an amount of at least $10", "err");
      return;
    }
    setBusy(true);
    try {
      await changeVault(action, amt, method, mode);
      setAmount("1000");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-3 lg:grid-cols-[400px_minmax(0,1fr)]">
        {/* DEPOSIT / WITHDRAW */}
        <div className="panel overflow-hidden">
          <PanelTitle eyebrow="Capital Gateway" title="Vault Funding" right={<span className="chip !border-emerald-400/30 !text-emerald-300">SIMULATED RAILS</span>} />
          <div className="space-y-3.5 p-4">
            <div className="grid grid-cols-2 gap-2">
              {(["live", "demo"] as Mode[]).map((m) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={`rounded-lg border py-2 font-mono-data text-[10px] font-bold tracking-wider transition ${
                    mode === m
                      ? "border-cyan-400/60 bg-cyan-400/15 text-cyan-200"
                      : "border-white/10 text-slate-400 hover:border-white/25"
                  }`}
                >
                  {m === "live" ? "LIVE SIM VAULT" : "PRACTICE ARENA"}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setAction("deposit")}
                className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 font-mono-data text-[10px] font-bold ${
                  action === "deposit" ? "btn-neon" : "border-white/10 text-slate-400"
                }`}
              >
                <ArrowDownToLine className="h-3.5 w-3.5" /> DEPOSIT
              </button>
              <button
                onClick={() => setAction("withdraw")}
                className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 font-mono-data text-[10px] font-bold ${
                  action === "withdraw" ? "btn-violet" : "border-white/10 text-slate-400"
                }`}
              >
                <ArrowUpFromLine className="h-3.5 w-3.5" /> WITHDRAW
              </button>
            </div>

            {action === "deposit" && (
              <div>
                <div className="label-xs mb-1.5">Select Simulated Rail</div>
                <div className="grid grid-cols-2 gap-2">
                  {METHODS.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setMethod(m.id)}
                      className={`flex items-center gap-2 rounded-lg border p-2 text-left transition ${
                        method === m.id
                          ? "border-cyan-400/50 bg-cyan-400/[0.08]"
                          : "border-white/[0.07] bg-white/[0.02] hover:border-white/20"
                      }`}
                    >
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md" style={{ background: `${m.color}18`, color: m.color }}>
                        <m.icon className="h-3.5 w-3.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-[10px] font-semibold text-slate-100">{m.label}</div>
                        <div className="truncate font-mono-data text-[8px] text-slate-500">{m.sub}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="label-xs">Amount (USD)</span>
                <span className="font-mono-data text-[10px] text-slate-400">
                  AVAIL ${formatPrice(activeWallet?.balance ?? 0, 2)}
                </span>
              </div>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono-data text-sm text-slate-500">$</span>
                <input
                  type="number"
                  min="10"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="input-holo w-full py-2.5 pl-7 pr-3 font-mono-data text-base font-bold"
                />
              </div>
              <div className="mt-2 grid grid-cols-4 gap-1.5">
                {[250, 1000, 5000, 10000].map((v) => (
                  <button
                    key={v}
                    onClick={() => setAmount(String(v))}
                    className="rounded border border-white/10 py-1 font-mono-data text-[10px] text-slate-400 hover:border-cyan-400/40 hover:text-cyan-300"
                  >
                    ${v >= 1000 ? `${v / 1000}K` : v}
                  </button>
                ))}
              </div>
            </div>

            <button
              disabled={busy}
              onClick={submit}
              className={`w-full rounded-xl py-3 font-display text-xs font-extrabold tracking-[0.14em] disabled:opacity-40 ${
                action === "deposit" ? "btn-neon" : "btn-violet"
              }`}
            >
              {busy ? "SETTLING..." : action === "deposit" ? `FUND ${mode === "live" ? "LIVE SIM" : "PRACTICE"} VAULT` : "WITHDRAW TO EXTERNAL LEDGER"}
            </button>

            <div className="flex items-start gap-2 rounded-lg border border-amber-400/20 bg-amber-400/[0.04] p-2.5 font-mono-data text-[9px] leading-relaxed text-amber-200/80">
              <LockKeyhole className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <div>
                <b>SIMULATED ENVIRONMENT:</b> Credits are virtual and have zero monetary value. No real deposits, withdrawals, brokerage accounts, or live crypto transfers occur. Live market prices are used purely for execution simulation.
              </div>
            </div>
          </div>
        </div>

        {/* WALLET OVERVIEW */}
        <div className="space-y-3">
          <div className="grid gap-3 md:grid-cols-2">
            {[
              { key: "live" as const, title: "LIVE SIM VAULT", subtitle: "Funded simulated capital", wallet: live, unrealized: liveUnrealized, accent: "#00f0ff", icon: Wallet },
              { key: "demo" as const, title: "PRACTICE ARENA", subtitle: "$100,000 paper capital", wallet: demo, unrealized: demoUnrealized, accent: "#a855f7", icon: Layers },
            ].map((w) => (
              <div key={w.key} className="panel overflow-hidden">
                <PanelTitle
                  eyebrow={w.subtitle}
                  title={w.title}
                  right={<span className="h-2 w-2 rounded-full" style={{ background: w.accent, boxShadow: `0 0 10px ${w.accent}` }} />}
                />
                <div className="p-4">
                  <div className="label-xs">Vault Balance</div>
                  <div className="font-mono-data text-2xl font-bold text-white">${formatPrice(w.wallet?.balance ?? 0, 2)}</div>
                  <div className="divider-glow my-3" />
                  <div className="grid grid-cols-2 gap-2 font-mono-data text-[10px]">
                    <div><div className="label-xs">Unrealized</div><div className={w.unrealized >= 0 ? "text-emerald-400" : "text-rose-400"}>{formatUsd(w.unrealized)}</div></div>
                    <div><div className="label-xs">Realized PnL</div><div className={(w.wallet?.realizedPnl ?? 0) >= 0 ? "text-emerald-400" : "text-rose-400"}>{formatUsd(w.wallet?.realizedPnl ?? 0)}</div></div>
                    <div><div className="label-xs">Total Funded</div><div className="text-slate-300">${formatPrice(w.wallet?.totalDeposited ?? 0, 2)}</div></div>
                    <div><div className="label-xs">Equity</div><div className="text-cyan-300">${formatPrice((w.wallet?.balance ?? 0) + w.unrealized, 2)}</div></div>
                  </div>
                  <button
                    onClick={() => {
                      setMode(w.key);
                      setTab("terminal");
                    }}
                    className="ghost-btn mt-3 w-full rounded-lg py-2 font-mono-data text-[10px]"
                  >
                    OPEN {w.key === "live" ? "LIVE SIM" : "PRACTICE"} TERMINAL →
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="panel overflow-hidden">
            <PanelTitle eyebrow="Ledger" title="Funding Transactions" right={<span className="chip">{deposits.length} ENTRIES</span>} />
            <div className="max-h-[230px] overflow-y-auto">
              <table className="w-full text-left font-mono-data text-[10px]">
                <thead className="border-b border-cyan-400/10 text-slate-500">
                  <tr><th className="px-4 py-2">TIME</th><th className="px-2 py-2">VAULT</th><th className="px-2 py-2">RAIL</th><th className="px-2 py-2">AMOUNT</th><th className="px-4 py-2">STATUS</th></tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04]">
                  {deposits.length === 0 && <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-500">No funding activity yet. Deposit simulated credits to unlock Live Sim trading.</td></tr>}
                  {deposits.map((d) => (
                    <tr key={d.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-2 text-slate-400">{timeAgo(d.createdAt)}</td>
                      <td className="px-2 py-2 text-slate-200">{d.mode.toUpperCase()}</td>
                      <td className="px-2 py-2 text-slate-300">{d.method}</td>
                      <td className={`px-2 py-2 font-bold ${d.amount >= 0 ? "text-emerald-400" : "text-rose-400"}`}>{formatUsd(d.amount)}</td>
                      <td className="px-4 py-2"><span className="chip !border-emerald-400/30 !text-emerald-300">{d.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* ALL POSITIONS */}
      <div className="panel overflow-hidden">
        <PanelTitle
          eyebrow="Complete Execution History"
          title="All Positions"
          right={
            <div className="flex items-center gap-2 pr-2">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              <button onClick={openDeposit} className="chip cursor-pointer hover:border-cyan-400/50">QUICK FUND</button>
            </div>
          }
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono-data text-[10px]">
            <thead className="border-b border-cyan-400/10 text-slate-500">
              <tr>
                <th className="px-4 py-2">VAULT</th>
                <th className="px-2 py-2">ASSET</th>
                <th className="px-2 py-2">SIDE</th>
                <th className="px-2 py-2">ENTRY</th>
                <th className="px-2 py-2">MARK / EXIT</th>
                <th className="px-2 py-2">MARGIN</th>
                <th className="px-2 py-2">TP / SL</th>
                <th className="px-2 py-2">PNL</th>
                <th className="px-2 py-2">STATUS</th>
                <th className="px-2 py-2">OPENED</th>
                <th className="px-4 py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {positions.length === 0 && <tr><td colSpan={11} className="px-4 py-8 text-center text-slate-500">No positions recorded yet.</td></tr>}
              {positions.slice(0, 40).map((p) => (
                <tr key={p.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-2 text-slate-300">{p.mode === "demo" ? "PRACTICE" : "LIVE SIM"}</td>
                  <td className="px-2 py-2 font-bold text-white">{p.symbol}</td>
                  <td className={`px-2 py-2 ${p.side === "LONG" ? "text-emerald-400" : "text-rose-400"}`}>{p.side} {p.leverage}x</td>
                  <td className="px-2 py-2 text-slate-300">${formatPrice(p.entryPrice, 4)}</td>
                  <td className="px-2 py-2 text-slate-300">${formatPrice(p.markPrice, 4)}</td>
                  <td className="px-2 py-2 text-slate-300">${formatPrice(p.margin, 2)}</td>
                  <td className="px-2 py-2 text-slate-500">
                    {p.takeProfit ? formatPrice(p.takeProfit, 4) : "—"} / {p.stopLoss ? formatPrice(p.stopLoss, 4) : "—"}
                  </td>
                  <td className={`px-2 py-2 font-bold ${p.livePnl >= 0 ? "text-emerald-400" : "text-rose-400"}`}>{formatUsd(p.livePnl)} ({p.livePnlPct.toFixed(1)}%)</td>
                  <td className="px-2 py-2"><span className={`chip ${p.status === "OPEN" ? "!border-cyan-400/40 !text-cyan-300" : ""}`}>{p.status}</span></td>
                  <td className="px-2 py-2 text-slate-500">{timeAgo(p.openedAt)}</td>
                  <td className="px-4 py-2 text-right">
                    {p.status === "OPEN" && (
                      <button onClick={() => closePosition(p.id)} className="rounded border border-white/15 px-2 py-0.5 text-[9px] text-slate-300 hover:border-rose-400/50 hover:text-rose-300">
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
