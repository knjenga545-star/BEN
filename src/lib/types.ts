export type Candle = {
  time: number;
  low: number;
  high: number;
  open: number;
  close: number;
  volume: number;
};

export type Trade = {
  trade_id: number;
  price: number;
  size: number;
  side: "buy" | "sell";
  time: string;
};

export type MarketSnapshot = {
  symbol: string;
  product: string;
  name: string;
  accent: string;
  decimals: number;
  price: number;
  bid: number;
  ask: number;
  open24h: number;
  high24h: number;
  low24h: number;
  volume24h: number;
  change24h: number;
  change24hPct: number;
  candles: Candle[];
  trades: Trade[];
  granularity: number;
  source: string;
  latencyMs: number;
  timestamp: number;
  sparkline: number[];
};

export type Signal = "STRONG BUY" | "BUY" | "HOLD" | "SELL" | "STRONG SELL";

export type Prediction = {
  symbol: string;
  signal: Signal;
  direction: "BULLISH" | "BEARISH" | "NEUTRAL";
  confidence: number;
  score: number;
  entry: number;
  target: number;
  stop: number;
  rr: number;
  horizons: { label: string; price: number; changePct: number; confidence: number }[];
  indicators: {
    rsi: number;
    ema9: number;
    ema21: number;
    ema50: number;
    macd: number;
    macdSignal: number;
    atr: number;
    atrPct: number;
    bbUpper: number;
    bbLower: number;
    volumeRatio: number;
    orderFlowDelta: number;
    trend: string;
    volatility: string;
    support: number;
    resistance: number;
  };
  rationale: string[];
  model: string;
  generatedAt: number;
};

export type OverviewItem = {
  symbol: string;
  product: string;
  name: string;
  accent: string;
  decimals: number;
  price: number;
  change24hPct: number;
  volume24h: number;
  sparkline: number[];
  signal: Signal;
  direction: "BULLISH" | "BEARISH" | "NEUTRAL";
  confidence: number;
  score: number;
  target: number;
  stop: number;
  source: string;
  latencyMs: number;
};

export type Overview = {
  items: OverviewItem[];
  timestamp: number;
  liveCount: number;
};

export type Wallet = {
  id: number;
  sessionId: string;
  mode: string;
  balance: number;
  startingBalance: number;
  totalDeposited: number;
  totalWithdrawn: number;
  realizedPnl: number;
  createdAt: string;
  updatedAt: string;
};

export type Position = {
  id: number;
  mode: string;
  symbol: string;
  side: string;
  entryPrice: number;
  exitPrice: number | null;
  quantity: number;
  margin: number;
  leverage: number;
  takeProfit: number | null;
  stopLoss: number | null;
  status: string;
  pnl: number;
  pnlPct: number;
  source: string;
  openedAt: string;
  closedAt: string | null;
  markPrice: number;
  livePnl: number;
  livePnlPct: number;
};

export type Deposit = {
  id: number;
  mode: string;
  amount: number;
  method: string;
  status: string;
  createdAt: string;
};

export type SignalRow = {
  id: number;
  symbol: string;
  signal: Signal;
  direction: string;
  confidence: number;
  price: number;
  targetPrice: number;
  stopPrice: number;
  horizon: string;
  rationale: string[];
  indicators: Record<string, unknown>;
  resolved: boolean;
  outcome: string | null;
  createdAt: string;
};

export type LedgerStats = {
  total: number;
  hits: number;
  misses: number;
  pending: number;
  accuracy: number;
  avgConfidence: number;
};

export type ChatMessage = {
  id: number;
  role: string;
  content: string;
  meta: string | null;
  createdAt: string;
};

export type BenAction = { label: string; intent: string };
export type BenReply = {
  content: string;
  focus?: { symbol: string; signal: string; confidence: number; target: number; stop: number };
  actions?: BenAction[];
};

export type Bootstrap = {
  sessionId: string;
  wallets: { live: Wallet; demo: Wallet };
  positions: Position[];
  deposits: Deposit[];
  overview: Overview;
  ledger: { signals: SignalRow[]; stats: LedgerStats };
  chat: ChatMessage[];
  serverTime: number;
};

export type StateResponse = {
  wallets: { live: Wallet; demo: Wallet };
  positions: Position[];
  deposits: Deposit[];
  stats: LedgerStats;
  serverTime: number;
};
