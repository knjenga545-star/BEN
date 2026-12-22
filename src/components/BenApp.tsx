"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  BrainCircuit,
  ChevronDown,
  CreditCard,
  FlaskConical,
  Radio,
  ShieldCheck,
  Terminal,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import { TerminalView } from "@/components/TerminalView";
import { PracticeView } from "@/components/PracticeView";
import { MindView } from "@/components/MindView";
import { VaultView } from "@/components/VaultView";
import { NeuralCore } from "@/components/visuals";
import type { AppCtx, Mode, Tab, TradeForm } from "@/components/view-types";
import { formatPrice } from "@/lib/format";
import type {
  Bootstrap,
  ChatMessage,
  Deposit,
  LedgerStats,
  MarketSnapshot,
  Overview,
  Position,
  Prediction,
  SignalRow,
  StateResponse,
  Wallet as WalletType,
} from "@/lib/types";

const NAV: { id: Tab; label: string; icon: typeof Terminal }[] = [
  { id: "terminal", label: "TERMINAL", icon: Terminal },
  { id: "practice", label: "PRACTICE ARENA", icon: FlaskConical },
  { id: "mind", label: "BEN MIND", icon: BrainCircuit },
  { id: "vault", label: "VAULT", icon: Wallet },
];

const INITIAL_FORM: TradeForm = {
  side: "LONG",
  margin: "250",
  leverage: 3,
  takeProfit: "",
  stopLoss: "",
};

export function BenApp() {
  const [tab, setTab] = useState<Tab>("terminal");
  const [mode, setMode] = useState<Mode>("live");
  const [selected, setSelected] = useState("BTC");
  const [timeframe, setTimeframe] = useState(900);
  const [booting, setBooting] = useState(true);

  const [overview, setOverview] = useState<Overview | null>(null);
  const [analysis, setAnalysis] = useState<{ snapshot: MarketSnapshot; prediction: Prediction } | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [wallets, setWallets] = useState<{ live: WalletType; demo: WalletType } | null>(null);
  const [positions, setPositions] = useState<Position[]>([]);
  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const [ledger, setLedger] = useState<{ signals: SignalRow[]; stats: LedgerStats } | null>(null);
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [tradeForm, setTradeForm] = useState<TradeForm>(INITIAL_FORM);
  const [executing, setExecuting] = useState(false);
  const [depositOpen, setDepositOpen] = useState(false);
  const [toast, setToast] = useState<{ msg: string; kind: "ok" | "err" } | null>(null);

  const autoFilledFor = useRef<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notify = useCallback((msg: string, kind: "ok" | "err" = "ok") => {
    setToast({ msg, kind });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4200);
  }, []);

  const refreshState = useCallback(async () => {
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as StateResponse;
      setWallets(data.wallets);
      setPositions(data.positions);
      setDeposits(data.deposits);
    } catch {
      /* keep last state on transient failure */
    }
  }, []);

  const refreshOverview = useCallback(async () => {
    try {
      const res = await fetch("/api/market/overview", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as Overview;
      setOverview(data);
    } catch {
      /* ignore */
    }
  }, []);

  const fetchAnalysis = useCallback(async (sym: string, tf: number) => {
    const product = `${sym}-USD`;
    setAnalysisLoading(true);
    try {
      const res = await fetch(`/api/market?product=${product}&tf=${tf}`, { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { snapshot: MarketSnapshot; prediction: Prediction };
      setAnalysis(data);
      if (autoFilledFor.current !== sym) {
        autoFilledFor.current = sym;
        const p = data.prediction;
        setTradeForm((f) => ({
          ...f,
          side: p.direction === "BEARISH" ? "SHORT" : "LONG",
          takeProfit: String(p.target),
          stopLoss: String(p.stop),
        }));
      }
    } catch {
      /* ignore */
    } finally {
      setAnalysisLoading(false);
    }
  }, []);

  // Bootstrap
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch("/api/bootstrap", { cache: "no-store" });
        if (!res.ok) throw new Error("bootstrap");
        const data = (await res.json()) as Bootstrap;
        if (!alive) return;
        setWallets(data.wallets);
        setPositions(data.positions);
        setDeposits(data.deposits);
        setOverview(data.overview);
        setLedger(data.ledger);
        setChat(data.chat);
        setSelected(data.overview.items[0]?.symbol ?? "BTC");
      } catch {
        notify("Neural link unstable — retrying live feeds", "err");
      } finally {
        if (alive) setBooting(false);
      }
    })();
    return () => { alive = false; };
  }, [notify]);

  // Live polling
  useEffect(() => {
    fetchAnalysis(selected, timeframe);
    const id = setInterval(() => fetchAnalysis(selected, timeframe), 4500);
    return () => clearInterval(id);
  }, [selected, timeframe, fetchAnalysis]);

  useEffect(() => {
    const a = setInterval(refreshOverview, 8500);
    const b = setInterval(refreshState, 6000);
    return () => { clearInterval(a); clearInterval(b); };
  }, [refreshOverview, refreshState]);

  // when switching to Mind tab refresh signal ledger
  useEffect(() => {
    if (tab !== "mind") return;
    fetch("/api/ben/signals", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setLedger(d))
      .catch(() => {});
  }, [tab]);

  const selectSymbol = useCallback((symbol: string, goTerminal = false) => {
    setSelected(symbol);
    autoFilledFor.current = null;
    if (goTerminal) setTab("terminal");
  }, []);

  const stageSignal = useCallback(() => {
    const p = analysis?.prediction;
    if (!p) return;
    setTradeForm((f) => ({
      ...f,
      side: p.direction === "BEARISH" ? "SHORT" : "LONG",
      takeProfit: String(p.target),
      stopLoss: String(p.stop),
      margin: Number(f.margin) >= 10 ? f.margin : "250",
    }));
    notify(`BEN ${p.signal} setup staged for ${p.symbol} · ${p.confidence}% confidence`);
  }, [analysis, notify]);

  const executeTrade = useCallback(
    async (source = "MANUAL") => {
      const margin = Number(tradeForm.margin);
      if (!Number.isFinite(margin) || margin < 10) {
        notify("Minimum margin is $10", "err");
        return;
      }
      if (mode === "live" && (wallets?.live.balance ?? 0) < margin) {
        setDepositOpen(true);
        notify("Deposit simulated credits into Live Sim Vault first", "err");
        return;
      }
      setExecuting(true);
      try {
        const res = await fetch("/api/trade", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "open",
            mode,
            symbol: selected,
            side: tradeForm.side,
            margin,
            leverage: tradeForm.leverage,
            takeProfit: tradeForm.takeProfit ? Number(tradeForm.takeProfit) : null,
            stopLoss: tradeForm.stopLoss ? Number(tradeForm.stopLoss) : null,
            source,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Execution failed");
        notify(`${tradeForm.side} ${selected} @ ${tradeForm.leverage}x executed in ${mode === "demo" ? "Practice Arena" : "Live Sim"}`);
        await refreshState();
      } catch (err) {
        notify(err instanceof Error ? err.message : "Execution failed", "err");
      } finally {
        setExecuting(false);
      }
    },
    [tradeForm, mode, selected, wallets, notify, refreshState]
  );

  const closePosition = useCallback(
    async (id: number) => {
      try {
        const res = await fetch("/api/trade", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "close", positionId: id }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Close failed");
        notify(`Position settled at $${formatPrice(data.exitPrice, 4)}`);
        await refreshState();
      } catch (err) {
        notify(err instanceof Error ? err.message : "Close failed", "err");
      }
    },
    [notify, refreshState]
  );

  const resetDemo = useCallback(async () => {
    try {
      const res = await fetch("/api/trade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset_demo" }),
      });
      if (!res.ok) throw new Error("Reset failed");
      setMode("demo");
      notify("Practice Arena reset — $100,000 paper credits restored");
      await refreshState();
    } catch {
      notify("Could not reset Practice Arena", "err");
    }
  }, [notify, refreshState]);

  const changeVault = useCallback(
    async (action: "deposit" | "withdraw", amount: number, method: string, targetMode: Mode) => {
      try {
        const res = await fetch("/api/vault", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, amount, method, mode: targetMode }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Vault error");
        notify(
          action === "deposit"
            ? `$${formatPrice(amount, 2)} simulated credits added to ${targetMode === "demo" ? "Practice" : "Live Sim"} Vault`
            : `$${formatPrice(amount, 2)} withdrawn from ${targetMode === "demo" ? "Practice" : "Live Sim"} Vault`
        );
        await refreshState();
      } catch (err) {
        notify(err instanceof Error ? err.message : "Vault error", "err");
      }
    },
    [notify, refreshState]
  );

  const sendChat = useCallback(async (text: string) => {
    const temp: ChatMessage = {
      id: -Date.now(),
      role: "user",
      content: text,
      meta: null,
      createdAt: new Date().toISOString(),
    };
    setChat((c) => [...c, temp]);
    setChatLoading(true);
    try {
      const res = await fetch("/api/ben/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: text, mode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Neural link error");
      setChat((c) => [...c, data.message as ChatMessage]);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Neural link error", "err");
    } finally {
      setChatLoading(false);
    }
  }, [mode, notify]);

  const stageScenario = useCallback(
    (cfg: {
      symbol: string;
      side: "LONG" | "SHORT";
      leverage: number;
      margin: number;
      tpOffset: number;
      slOffset: number;
      label: string;
    }) => {
      const price = analysis?.snapshot.symbol === cfg.symbol
        ? analysis.snapshot.price
        : overview?.items.find((i) => i.symbol === cfg.symbol)?.price ?? 0;
      if (!price) return;
      setSelected(cfg.symbol);
      autoFilledFor.current = cfg.symbol;
      setTradeForm({
        side: cfg.side,
        margin: String(cfg.margin),
        leverage: cfg.leverage,
        takeProfit: String(
          Number((price * (cfg.side === "LONG" ? 1 + cfg.tpOffset : 1 - cfg.tpOffset)).toFixed(
            cfg.symbol === "BTC" || cfg.symbol === "ETH" ? 2 : 4
          ))
        ),
        stopLoss: String(
          Number((price * (cfg.side === "LONG" ? 1 - cfg.slOffset : 1 + cfg.slOffset)).toFixed(
            cfg.symbol === "BTC" || cfg.symbol === "ETH" ? 2 : 4
          ))
        ),
      });
      notify(`Scenario loaded: ${cfg.label} · review and execute in Terminal`);
    },
    [analysis, overview, notify]
  );

  const ctx: AppCtx = {
    tab, setTab, mode, setMode, selected, selectSymbol, timeframe, setTimeframe,
    overview, analysis, analysisLoading, wallets, positions, deposits, ledger, chat, chatLoading,
    tradeForm, setTradeForm, openDeposit: () => setDepositOpen(true), notify, refresh: refreshState,
    stageSignal, executeTrade, executing, sendChat, closePosition, resetDemo, changeVault, stageScenario,
  };

  const activeWallet = wallets?.[mode];
  const liveFeed = (overview?.liveCount ?? 0) > 0;
  const firstLatency = overview?.items[0]?.latencyMs ?? 0;

  if (booting) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-5">
        <div className="pointer-events-none absolute inset-0 holo-bg" />
        <NeuralCore size={190} label="INITIALIZING NEURAL LINK" />
        <div className="font-display text-lg font-bold tracking-[0.3em] neon-cyan">BEN</div>
        <div className="font-mono-data text-[10px] tracking-[0.2em] text-slate-400">
          CONNECTING TO LIVE TRADE GRAPHS · CALIBRATING ENSEMBLE...
        </div>
        <div className="h-1 w-56 overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-2/3 animate-pulse rounded-full bg-gradient-to-r from-cyan-400 to-violet-400 shadow-[0_0_12px_#00f0ff]" />
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen pb-10">
      <div className="pointer-events-none fixed inset-0 holo-bg opacity-70" />

      {/* HEADER */}
      <header className="sticky top-0 z-40 border-b border-cyan-400/15 bg-[#040814]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1720px] flex-wrap items-center justify-between gap-3 px-4 py-2.5">
          {/* brand */}
          <div className="flex items-center gap-2.5">
            <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/40 bg-cyan-400/[0.06] shadow-[0_0_20px_rgba(0,240,255,0.18)]">
              <NeuralCore size={34} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-xl font-extrabold tracking-[0.18em] neon-cyan">BEN</span>
                <span className="chip !text-[8px] !border-violet-400/35 !text-violet-300">AI v4.2</span>
              </div>
              <div className="font-mono-data text-[8px] tracking-[0.18em] text-slate-500">QUANTUM TRADING INTELLIGENCE</div>
            </div>
          </div>

          {/* nav */}
          <nav className="order-3 flex w-full items-center gap-1 overflow-x-auto rounded-xl border border-white/[0.06] bg-black/30 p-1 lg:order-2 lg:w-auto">
            {NAV.map((n) => (
              <button
                key={n.id}
                onClick={() => setTab(n.id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono-data text-[10px] font-semibold tracking-wider transition ${
                  tab === n.id
                    ? "bg-cyan-400/15 text-cyan-200 shadow-[inset_0_0_0_1px_rgba(0,240,255,0.4),0_0_14px_rgba(0,240,255,0.12)]"
                    : "text-slate-400 hover:text-slate-100"
                }`}
              >
                <n.icon className="h-3.5 w-3.5" /> {n.label}
              </button>
            ))}
          </nav>

          {/* right controls */}
          <div className="order-2 flex items-center gap-2 lg:order-3">
            <div className="hidden items-center gap-1.5 rounded-lg border border-emerald-400/25 bg-emerald-400/[0.05] px-2.5 py-1.5 font-mono-data text-[9px] text-emerald-300 xl:flex">
              <Radio className="h-3 w-3 animate-pulse" />
              {liveFeed ? "COINBASE LIVE" : "SIM FEED"} · {firstLatency}ms
            </div>

            <div className="flex rounded-lg border border-white/10 bg-black/40 p-0.5">
              <button
                onClick={() => setMode("live")}
                className={`rounded-md px-2.5 py-1 font-mono-data text-[9px] font-bold transition ${
                  mode === "live" ? "bg-cyan-400/20 text-cyan-200" : "text-slate-500 hover:text-slate-300"
                }`}
              >
                LIVE SIM
              </button>
              <button
                onClick={() => setMode("demo")}
                className={`flex items-center gap-1 rounded-md px-2.5 py-1 font-mono-data text-[9px] font-bold transition ${
                  mode === "demo" ? "bg-violet-400/20 text-violet-200" : "text-slate-500 hover:text-slate-300"
                }`}
              >
                <FlaskConical className="h-2.5 w-2.5" /> PRACTICE
              </button>
            </div>

            <button
              onClick={() => setDepositOpen(true)}
              className="flex items-center gap-2 rounded-lg border border-cyan-400/30 bg-cyan-400/[0.07] px-2.5 py-1.5 transition hover:border-cyan-400/60"
            >
              <Wallet className="h-3.5 w-3.5 text-cyan-300" />
              <span className="font-mono-data text-xs font-bold text-white">${formatPrice(activeWallet?.balance ?? 0, 2)}</span>
              <span className="hidden rounded bg-cyan-400/20 px-1.5 py-0.5 font-mono-data text-[8px] font-bold text-cyan-200 sm:inline">DEPOSIT</span>
            </button>
          </div>
        </div>

        {/* live ticker tape */}
        <div className="flex items-center gap-2 overflow-hidden border-t border-cyan-400/[0.08] bg-[#030610] py-1.5 font-mono-data text-[10px]">
          <span className="z-10 flex shrink-0 items-center gap-1 border-r border-cyan-400/15 bg-[#030610] px-3 text-cyan-400">
            <Activity className="h-3 w-3 animate-pulse" /> LIVE TAPE
          </span>
          <div className="relative flex-1 overflow-hidden">
            <div className="animate-marquee flex w-max gap-6">
              {[...(overview?.items ?? []), ...(overview?.items ?? [])].map((item, idx) => (
                <button
                  key={`${item.symbol}-${idx}`}
                  onClick={() => selectSymbol(item.symbol)}
                  className="flex shrink-0 items-center gap-2 hover:opacity-80"
                >
                  <span className="font-bold text-slate-200">{item.symbol}</span>
                  <span className="text-slate-400">${formatPrice(item.price, item.decimals)}</span>
                  <span className={item.change24hPct >= 0 ? "text-emerald-400" : "text-rose-400"}>
                    {item.change24hPct >= 0 ? "▲" : "▼"} {Math.abs(item.change24hPct).toFixed(2)}%
                  </span>
                  <span className="text-violet-300/70">{item.signal}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* MAIN */}
      <main className="relative mx-auto max-w-[1720px] px-3 pt-3">
        {tab === "terminal" && <TerminalView ctx={ctx} />}
        {tab === "practice" && <PracticeView ctx={ctx} />}
        {tab === "mind" && <MindView ctx={ctx} />}
        {tab === "vault" && <VaultView ctx={ctx} />}

        <footer className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-cyan-400/10 px-2 pt-4 font-mono-data text-[9px] text-slate-600">
          <div>BEN // QUANTUM AI TRADING INTELLIGENCE · LIVE DATA: COINBASE EXCHANGE PUBLIC FEEDS</div>
          <div>SIMULATED EXECUTION ENVIRONMENT · NO REAL FUNDS OR FINANCIAL ADVICE</div>
        </footer>
      </main>

      {/* DEPOSIT MODAL */}
      {depositOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onClick={() => setDepositOpen(false)}>
          <div className="panel panel-violet w-full max-w-md overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-cyan-400/15 px-4 py-3">
              <div>
                <div className="label-xs">Capital Gateway</div>
                <h3 className="font-display text-sm font-bold tracking-wider text-white">FUND BEN VAULT</h3>
              </div>
              <button onClick={() => setDepositOpen(false)} className="ghost-btn rounded-lg p-1.5"><X className="h-4 w-4" /></button>
            </div>
            <QuickDeposit
              mode={mode}
              setMode={setMode}
              balance={activeWallet?.balance ?? 0}
              onDeposit={async (amt, method, m) => {
                await changeVault("deposit", amt, method, m);
                setDepositOpen(false);
              }}
            />
          </div>
        </div>
      )}

      {/* TOAST */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-2 rounded-xl border px-4 py-3 font-mono-data text-[11px] shadow-2xl backdrop-blur-xl ${
            toast.kind === "err"
              ? "border-rose-400/50 bg-rose-950/85 text-rose-100"
              : "border-cyan-400/50 bg-[#041420]/90 text-cyan-100"
          }`}
        >
          {toast.kind === "err" ? <ShieldCheck className="h-4 w-4 shrink-0 text-rose-300" /> : <Zap className="h-4 w-4 shrink-0 text-cyan-300" />}
          <span>{toast.msg}</span>
          <button onClick={() => setToast(null)} className="ml-2 opacity-60 hover:opacity-100"><X className="h-3.5 w-3.5" /></button>
        </div>
      )}
    </div>
  );
}

function QuickDeposit({
  mode,
  setMode,
  balance,
  onDeposit,
}: {
  mode: Mode;
  setMode: (m: Mode) => void;
  balance: number;
  onDeposit: (amount: number, method: string, mode: Mode) => Promise<void>;
}) {
  const [amount, setAmount] = useState("1000");
  const [method, setMethod] = useState("QUANTUM CREDIT RAIL");
  const [busy, setBusy] = useState(false);

  return (
    <div className="space-y-3.5 p-4">
      <div className="grid grid-cols-2 gap-2">
        {(["live", "demo"] as Mode[]).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`rounded-lg border py-2 font-mono-data text-[10px] font-bold ${
              mode === m ? "btn-neon" : "border-white/10 text-slate-400"
            }`}
          >
            {m === "live" ? "LIVE SIM VAULT" : "PRACTICE ARENA"}
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-black/25 px-3 py-2 font-mono-data text-[10px]">
        <span className="text-slate-500">CURRENT BALANCE</span>
        <span className="font-bold text-white">${formatPrice(balance, 2)}</span>
      </div>
      <div>
        <div className="label-xs mb-1">Deposit Amount (Simulated USD)</div>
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
            <button key={v} onClick={() => setAmount(String(v))} className="rounded border border-white/10 py-1 font-mono-data text-[10px] text-slate-400 hover:border-cyan-400/50 hover:text-cyan-200">
              ${v >= 1000 ? `${v / 1000}K` : v}
            </button>
          ))}
        </div>
      </div>
      <div>
        <div className="label-xs mb-1">Simulated Funding Rail</div>
        <div className="relative">
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value)}
            className="input-holo w-full appearance-none px-3 py-2 font-mono-data text-[11px]"
          >
            <option value="QUANTUM CREDIT RAIL">Quantum Credit Rail (Instant)</option>
            <option value="USDC BRIDGE">USDC Bridge (L2 Simulated)</option>
            <option value="BTC LIGHTNING">BTC Lightning (Instant)</option>
            <option value="NEURAL CARD">Neural Card (Visa / MC)</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        </div>
      </div>
      <button
        disabled={busy || Number(amount) < 10}
        onClick={async () => {
          setBusy(true);
          try { await onDeposit(Number(amount), method, mode); } finally { setBusy(false); }
        }}
        className="btn-neon flex w-full items-center justify-center gap-2 rounded-xl py-3 font-display text-xs font-extrabold tracking-[0.14em] disabled:opacity-40"
      >
        <CreditCard className="h-4 w-4" /> {busy ? "SETTLING CREDITS..." : "CONFIRM SIMULATED DEPOSIT"}
      </button>
      <div className="flex items-start gap-2 font-mono-data text-[9px] leading-relaxed text-amber-200/70">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Virtual credits only — zero real money is transferred. Trades execute against live exchange prices.
      </div>
    </div>
  );
}
