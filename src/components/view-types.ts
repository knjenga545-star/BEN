import type { Dispatch, SetStateAction } from "react";
import type {
  ChatMessage,
  Deposit,
  LedgerStats,
  MarketSnapshot,
  Overview,
  Position,
  Prediction,
  SignalRow,
  Wallet,
} from "@/lib/types";

export type Tab = "terminal" | "practice" | "mind" | "vault";
export type Mode = "live" | "demo";

export type TradeForm = {
  side: "LONG" | "SHORT";
  margin: string;
  leverage: number;
  takeProfit: string;
  stopLoss: string;
};

export type AppCtx = {
  tab: Tab;
  setTab: (t: Tab) => void;
  mode: Mode;
  setMode: (m: Mode) => void;
  selected: string;
  selectSymbol: (symbol: string, goTerminal?: boolean) => void;
  timeframe: number;
  setTimeframe: (tf: number) => void;
  overview: Overview | null;
  analysis: { snapshot: MarketSnapshot; prediction: Prediction } | null;
  analysisLoading: boolean;
  wallets: { live: Wallet; demo: Wallet } | null;
  positions: Position[];
  deposits: Deposit[];
  ledger: { signals: SignalRow[]; stats: LedgerStats } | null;
  chat: ChatMessage[];
  chatLoading: boolean;
  tradeForm: TradeForm;
  setTradeForm: Dispatch<SetStateAction<TradeForm>>;
  openDeposit: () => void;
  notify: (message: string, kind?: "ok" | "err") => void;
  refresh: () => Promise<void>;
  stageSignal: () => void;
  executeTrade: (source?: string) => Promise<void>;
  executing: boolean;
  sendChat: (text: string) => Promise<void>;
  closePosition: (id: number) => Promise<void>;
  resetDemo: () => Promise<void>;
  changeVault: (action: "deposit" | "withdraw", amount: number, method: string, mode: Mode) => Promise<void>;
  stageScenario: (cfg: {
    symbol: string;
    side: "LONG" | "SHORT";
    leverage: number;
    margin: number;
    tpOffset: number;
    slOffset: number;
    label: string;
  }) => void;
};
