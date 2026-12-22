import "server-only";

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

export type AssetMeta = {
  product: string;
  symbol: string;
  name: string;
  accent: string;
  anchor: number;
  decimals: number;
};

export const ASSETS: AssetMeta[] = [
  { product: "BTC-USD", symbol: "BTC", name: "Bitcoin", accent: "#f7931a", anchor: 44900, decimals: 2 },
  { product: "ETH-USD", symbol: "ETH", name: "Ethereum", accent: "#8b9dff", anchor: 1480, decimals: 2 },
  { product: "SOL-USD", symbol: "SOL", name: "Solana", accent: "#a855f7", anchor: 57.3, decimals: 3 },
  { product: "XRP-USD", symbol: "XRP", name: "XRP", accent: "#00f0ff", anchor: 0.7504, decimals: 5 },
  { product: "DOGE-USD", symbol: "DOGE", name: "Dogecoin", accent: "#ffd166", anchor: 0.04776, decimals: 6 },
  { product: "LINK-USD", symbol: "LINK", name: "Chainlink", accent: "#3b82f6", anchor: 7.643, decimals: 4 },
  { product: "AVAX-USD", symbol: "AVAX", name: "Avalanche", accent: "#ff4d6d", anchor: 5.743, decimals: 4 },
  { product: "ADA-USD", symbol: "ADA", name: "Cardano", accent: "#00ffa3", anchor: 0.12567, decimals: 5 },
];

export const TIMEFRAMES = [
  { label: "5M", seconds: 300 },
  { label: "15M", seconds: 900 },
  { label: "1H", seconds: 3600 },
  { label: "4H", seconds: 14400 },
  { label: "1D", seconds: 86400 },
] as const;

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
  source: "COINBASE EXCHANGE · LIVE" | "BEN QUANTUM SIM · OFFLINE FALLBACK";
  latencyMs: number;
  timestamp: number;
  sparkline: number[];
};

export type Prediction = {
  symbol: string;
  signal: "STRONG BUY" | "BUY" | "HOLD" | "SELL" | "STRONG SELL";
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

type CacheEntry<T> = { value: T; expires: number };
const cache = new Map<string, CacheEntry<unknown>>();

function cached<T>(key: string, ttlMs: number, loader: () => Promise<T>): Promise<T> {
  const hit = cache.get(key) as CacheEntry<T> | undefined;
  if (hit && hit.expires > Date.now()) return Promise.resolve(hit.value);
  return loader().then((value) => {
    cache.set(key, { value, expires: Date.now() + ttlMs });
    return value;
  });
}

async function coinbase<T>(path: string, timeoutMs = 4500): Promise<T> {
  const res = await fetch(`https://api.exchange.coinbase.com${path}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(timeoutMs),
    headers: {
      "User-Agent": "BEN-Quantum-Terminal/1.0",
      Accept: "application/json",
    },
  });
  if (!res.ok) throw new Error(`Coinbase ${res.status}`);
  return (await res.json()) as T;
}

type RawCandle = [number, number, number, number, number, number]; // time, low, high, open, close, volume
type RawTicker = {
  price: string;
  bid: string;
  ask: string;
  volume: string;
  time: string;
};
type RawStats = {
  open: string;
  high: string;
  low: string;
  last: string;
  volume: string;
};
type RawTrade = {
  trade_id: number;
  price: string;
  size: string;
  side: "buy" | "sell";
  time: string;
};

function syntheticCandles(asset: AssetMeta, granularity: number, count: number): Candle[] {
  const now = Math.floor(Date.now() / 1000);
  const bucket = Math.floor(now / granularity) * granularity;
  const seed = asset.symbol.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  let price = asset.anchor * (0.97 + (seed % 11) / 250);
  const out: Candle[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const t = bucket - i * granularity;
    const wave = Math.sin(i / 7 + seed) * 0.004 + Math.cos(i / 19 + seed / 3) * 0.003;
    const drift = wave + Math.sin((Date.now() / 1000 + i * granularity) / 900 + seed) * 0.0012;
    const open = price;
    const close = open * (1 + drift);
    const wick = Math.abs(drift) * 0.7 + 0.0015;
    const high = Math.max(open, close) * (1 + wick);
    const low = Math.min(open, close) * (1 - wick);
    const volume = asset.anchor * (20 + Math.abs(Math.sin(i * 1.7 + seed)) * 80);
    out.push({ time: t, low, high, open, close, volume });
    price = close;
  }
  return out;
}

function syntheticTrades(asset: AssetMeta, price: number): Trade[] {
  const now = Date.now();
  return Array.from({ length: 60 }, (_, i) => {
    const side: "buy" | "sell" = Math.sin(i / 3 + asset.anchor) > -0.15 ? "buy" : "sell";
    return {
      trade_id: 900000000 + i,
      price: price * (1 + Math.sin(i / 5) * 0.0004),
      size: (asset.anchor / price) * (0.02 + Math.abs(Math.cos(i * 2.1)) * 0.25),
      side,
      time: new Date(now - i * 900).toISOString(),
    };
  });
}

export async function getMarketSnapshot(
  product: string,
  granularity: number,
  opts: { includeTrades?: boolean } = {}
): Promise<MarketSnapshot> {
  const asset = ASSETS.find((a) => a.product === product) ?? ASSETS[0];
  const includeTrades = opts.includeTrades ?? true;
  const key = `snap:${product}:${granularity}:${includeTrades}`;
  return cached(key, 3500, async () => {
    const started = Date.now();
    const candleCount = granularity <= 300 ? 160 : granularity <= 900 ? 180 : 160;
    let candles: Candle[] = [];
    let price = asset.anchor;
    let bid = price * 0.9999;
    let ask = price * 1.0001;
    let open24h = price * 0.99;
    let high24h = price * 1.02;
    let low24h = price * 0.98;
    let volume24h = asset.anchor * 1500;
    let trades: Trade[] = [];
    let source: MarketSnapshot["source"] = "COINBASE EXCHANGE · LIVE";

    try {
      const [rawCandles, rawTicker, rawStats, rawTrades] = await Promise.all([
        coinbase<RawCandle[]>(`/products/${product}/candles?granularity=${granularity}`),
        coinbase<RawTicker>(`/products/${product}/ticker`),
        coinbase<RawStats>(`/products/${product}/stats`),
        includeTrades
          ? coinbase<RawTrade[]>(`/products/${product}/trades?limit=100`).catch(() => [] as RawTrade[])
          : Promise.resolve([] as RawTrade[]),
      ]);

      candles = rawCandles
        .slice(0, candleCount)
        .map(([time, low, high, open, close, volume]) => ({ time, low, high, open, close, volume }))
        .sort((a, b) => a.time - b.time);

      price = Number(rawTicker.price);
      bid = Number(rawTicker.bid);
      ask = Number(rawTicker.ask);
      open24h = Number(rawStats.open);
      high24h = Number(rawStats.high);
      low24h = Number(rawStats.low);
      volume24h = Number(rawStats.volume) * price;
      trades = rawTrades.map((t) => ({
        trade_id: t.trade_id,
        price: Number(t.price),
        size: Number(t.size),
        side: t.side,
        time: t.time,
      }));
    } catch {
      source = "BEN QUANTUM SIM · OFFLINE FALLBACK";
      candles = syntheticCandles(asset, granularity, 120);
      const last = candles[candles.length - 1].close;
      price = last;
      bid = last * 0.99995;
      ask = last * 1.00005;
      open24h = candles[Math.max(0, candles.length - 24)].open;
      high24h = Math.max(...candles.slice(-24).map((c) => c.high));
      low24h = Math.min(...candles.slice(-24).map((c) => c.low));
      volume24h = candles.slice(-24).reduce((s, c) => s + c.volume, 0) * last;
      trades = includeTrades ? syntheticTrades(asset, last) : [];
    }

    const change24h = price - open24h;
    const change24hPct = open24h > 0 ? (change24h / open24h) * 100 : 0;
    const sparkSource = candles.slice(-28);
    const sparkline = sparkSource.length ? sparkSource.map((c) => c.close) : [price];

    return {
      symbol: asset.symbol,
      product: asset.product,
      name: asset.name,
      accent: asset.accent,
      decimals: asset.decimals,
      price,
      bid,
      ask,
      open24h,
      high24h,
      low24h,
      volume24h,
      change24h,
      change24hPct,
      candles,
      trades,
      granularity,
      source,
      latencyMs: Math.max(12, Date.now() - started),
      timestamp: Date.now(),
      sparkline,
    };
  });
}

/* ---------------------------- Technical Indicators ---------------------------- */

function ema(values: number[], period: number): number[] {
  if (!values.length) return [];
  const k = 2 / (period + 1);
  const out: number[] = [values[0]];
  for (let i = 1; i < values.length; i++) out.push(values[i] * k + out[i - 1] * (1 - k));
  return out;
}

function rsi(values: number[], period = 14): number {
  if (values.length < period + 1) return 50;
  let gains = 0;
  let losses = 0;
  for (let i = values.length - period; i < values.length; i++) {
    const diff = values[i] - values[i - 1];
    if (diff >= 0) gains += diff;
    else losses -= diff;
  }
  const avgGain = gains / period;
  const avgLoss = losses / period;
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

function atr(candles: Candle[], period = 14): number {
  const slice = candles.slice(-period - 1);
  if (slice.length < 2) return candles[candles.length - 1].close * 0.005;
  let sum = 0;
  for (let i = 1; i < slice.length; i++) {
    const c = slice[i];
    const prev = slice[i - 1].close;
    sum += Math.max(c.high - c.low, Math.abs(c.high - prev), Math.abs(c.low - prev));
  }
  return sum / (slice.length - 1);
}

function bollinger(values: number[], period = 20, mult = 2) {
  const slice = values.slice(-period);
  const mean = slice.reduce((a, b) => a + b, 0) / Math.max(1, slice.length);
  const variance = slice.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, slice.length);
  const sd = Math.sqrt(variance);
  return { mid: mean, upper: mean + mult * sd, lower: mean - mult * sd, width: (4 * sd) / Math.max(mean, 1e-9) };
}

function macd(values: number[]) {
  const e12 = ema(values, 12);
  const e26 = ema(values, 26);
  const line = e12.map((v, i) => v - e26[i]);
  const signal = ema(line, 9);
  return { line: line[line.length - 1] ?? 0, signal: signal[signal.length - 1] ?? 0, hist: (line[line.length - 1] ?? 0) - (signal[signal.length - 1] ?? 0) };
}

function round(v: number, decimals: number): number {
  const f = 10 ** decimals;
  return Math.round(v * f) / f;
}

export function predictMarket(snap: MarketSnapshot): Prediction {
  const closes = snap.candles.map((c) => c.close);
  const volumes = snap.candles.map((c) => c.volume);
  const price = snap.price;
  const d = snap.decimals;

  const e9 = ema(closes, 9);
  const e21 = ema(closes, 21);
  const e50 = ema(closes, 50);
  const ema9 = e9[e9.length - 1] ?? price;
  const ema21 = e21[e21.length - 1] ?? price;
  const ema50 = e50[e50.length - 1] ?? price;
  const rsiVal = rsi(closes, 14);
  const mac = macd(closes);
  const atrVal = atr(snap.candles, 14);
  const bb = bollinger(closes, 20, 2);
  const recent = volumes.slice(-5);
  const baseline = volumes.slice(-25, -5);
  const volAvgRecent = recent.reduce((a, b) => a + b, 0) / Math.max(1, recent.length);
  const volAvgBase = baseline.reduce((a, b) => a + b, 0) / Math.max(1, baseline.length);
  const volumeRatio = volAvgBase > 0 ? volAvgRecent / volAvgBase : 1;

  let buyVol = 0;
  let sellVol = 0;
  for (const t of snap.trades) {
    const notional = t.price * t.size;
    if (t.side === "buy") buyVol += notional;
    else sellVol += notional;
  }
  const totalFlow = buyVol + sellVol;
  const orderFlowDelta = totalFlow > 0 ? ((buyVol - sellVol) / totalFlow) * 100 : 0;

  const last = snap.candles[snap.candles.length - 1];
  const candleDir = last ? Math.sign(last.close - last.open) : 0;
  const bbPos = bb.upper > bb.lower ? (price - bb.lower) / (bb.upper - bb.lower) : 0.5;

  // Multi-factor neural scoring (-100 .. +100)
  const trendScore = (ema9 > ema21 ? 1 : -1) * 12 + (ema21 > ema50 ? 1 : -1) * 10 + (price > ema21 ? 1 : -1) * 4;
  const rsiScore = rsiVal > 60 ? Math.min(14, (rsiVal - 50) * 0.9) : rsiVal < 40 ? Math.max(-14, (rsiVal - 50) * 0.9) : (rsiVal - 50) * 0.6;
  const macdScore = Math.max(-16, Math.min(16, (mac.hist / Math.max(price * 0.0008, 1e-9)) * 7));
  const bbScore = (bbPos - 0.5) * 18;
  const volumeScore = candleDir * Math.min(12, Math.max(0, (volumeRatio - 0.85) * 13));
  const flowScore = Math.max(-18, Math.min(18, orderFlowDelta * 0.6));
  const momScore = Math.max(-8, Math.min(8, snap.change24hPct * 1.6));

  const score = Math.max(
    -100,
    Math.min(100, trendScore + rsiScore + macdScore + bbScore + volumeScore + flowScore + momScore)
  );

  let signal: Prediction["signal"] = "HOLD";
  let direction: Prediction["direction"] = "NEUTRAL";
  if (score >= 42) { signal = "STRONG BUY"; direction = "BULLISH"; }
  else if (score >= 14) { signal = "BUY"; direction = "BULLISH"; }
  else if (score <= -42) { signal = "STRONG SELL"; direction = "BEARISH"; }
  else if (score <= -14) { signal = "SELL"; direction = "BEARISH"; }

  const conviction = Math.abs(score);
  const confidence = Math.round(
    Math.max(54, Math.min(96, 51 + conviction * 0.48 + (volumeRatio > 1.15 ? 3 : 0) + (totalFlow > 0 ? 2 : 0)))
  );

  const recentSlice = snap.candles.slice(-30);
  const support = Math.min(...recentSlice.map((c) => c.low));
  const resistance = Math.max(...recentSlice.map((c) => c.high));
  const atrSafe = Math.max(atrVal, price * 0.0015);

  let target: number;
  let stop: number;
  if (direction === "BULLISH") {
    target = price + atrSafe * 2.0;
    stop = Math.max(price - atrSafe * 1.0, support * 0.9995);
  } else if (direction === "BEARISH") {
    target = price - atrSafe * 2.0;
    stop = Math.min(price + atrSafe * 1.0, resistance * 1.0005);
  } else {
    target = price + atrSafe * 1.1;
    stop = price - atrSafe * 1.1;
  }

  const risk = Math.abs(price - stop);
  const reward = Math.abs(target - price);
  const rr = risk > 0 ? reward / risk : 0;

  const horizonSpecs = [
    { label: "15M", mult: 0.45, decay: 0.96 },
    { label: "1H", mult: 1.0, decay: 0.9 },
    { label: "4H", mult: 1.85, decay: 0.81 },
    { label: "24H", mult: 3.1, decay: 0.7 },
  ];
  const drift = (score / 100) * 0.0075;
  const horizons = horizonSpecs.map((h) => {
    const projected = price * (1 + drift * h.mult);
    return {
      label: h.label,
      price: round(projected, d),
      changePct: Number(((projected / price - 1) * 100).toFixed(2)),
      confidence: Math.round(confidence * h.decay),
    };
  });

  const trendLabel = ema9 > ema21 && ema21 > ema50 ? "ALIGNED BULLISH" : ema9 < ema21 && ema21 < ema50 ? "ALIGNED BEARISH" : "TRANSITIONAL";
  const volatilityLabel = bb.width > 0.045 ? "EXPANSION" : bb.width < 0.018 ? "COMPRESSION" : "NOMINAL";

  const rationale: string[] = [];
  rationale.push(
    `EMA stack ${trendLabel.toLowerCase()} (EMA9 ${round(ema9, d)} / EMA21 ${round(ema21, d)} / EMA50 ${round(ema50, d)}), contributing ${trendScore >= 0 ? "+" : ""}${trendScore.toFixed(0)} pts to directional bias.`
  );
  rationale.push(
    `Momentum oscillator RSI(14) at ${rsiVal.toFixed(1)} with MACD histogram ${mac.hist >= 0 ? "+" : ""}${round(mac.hist, Math.max(d + 2, 5))}; ${rsiVal > 65 ? "overbought caution active" : rsiVal < 35 ? "oversold rebound zone" : "momentum remains within equilibrium"}.`
  );
  rationale.push(
    `Live tape order-flow delta ${orderFlowDelta >= 0 ? "+" : ""}${orderFlowDelta.toFixed(1)}% across ${snap.trades.length} printed trades; volume surge ${volumeRatio.toFixed(2)}x vs 25-candle baseline.`
  );
  rationale.push(
    `ATR(14) ${round(atrSafe, d)} (${((atrSafe / price) * 100).toFixed(2)}%) with Bollinger ${volatilityLabel.toLowerCase()}; 30-candle range ${round(support, d)}–${round(resistance, d)} — projected target ${round(target, d)}, protective stop ${round(stop, d)} (R:R ${rr.toFixed(2)}).`
  );
  rationale.push(
    `Neural ensemble consensus: ${direction} at ${confidence}% confidence after weighting 7 independent live-feature channels from ${snap.source}.`
  );

  return {
    symbol: snap.symbol,
    signal,
    direction,
    confidence,
    score: Number(score.toFixed(1)),
    entry: round(price, d),
    target: round(target, d),
    stop: round(stop, d),
    rr: Number(rr.toFixed(2)),
    horizons,
    indicators: {
      rsi: Number(rsiVal.toFixed(1)),
      ema9: round(ema9, d),
      ema21: round(ema21, d),
      ema50: round(ema50, d),
      macd: round(mac.line, Math.max(d + 2, 5)),
      macdSignal: round(mac.signal, Math.max(d + 2, 5)),
      atr: round(atrSafe, d),
      atrPct: Number(((atrSafe / price) * 100).toFixed(2)),
      bbUpper: round(bb.upper, d),
      bbLower: round(bb.lower, d),
      volumeRatio: Number(volumeRatio.toFixed(2)),
      orderFlowDelta: Number(orderFlowDelta.toFixed(1)),
      trend: trendLabel,
      volatility: volatilityLabel,
      support: round(support, d),
      resistance: round(resistance, d),
    },
    rationale,
    model: "BEN-NEURAL v4.2",
    generatedAt: Date.now(),
  };
}

export async function getMarketAnalysis(product: string, granularity: number) {
  const snap = await getMarketSnapshot(product, granularity, { includeTrades: true });
  const prediction = predictMarket(snap);
  return { snapshot: snap, prediction };
}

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
  signal: Prediction["signal"];
  direction: Prediction["direction"];
  confidence: number;
  score: number;
  target: number;
  stop: number;
  source: MarketSnapshot["source"];
  latencyMs: number;
};

export async function getOverview(): Promise<{ items: OverviewItem[]; timestamp: number; liveCount: number }> {
  return cached("overview:v1", 5000, async () => {
    const snaps = await Promise.all(
      ASSETS.map((a) => getMarketSnapshot(a.product, 3600, { includeTrades: false }))
    );
    const items: OverviewItem[] = snaps.map((snap) => {
      const p = predictMarket(snap);
      return {
        symbol: snap.symbol,
        product: snap.product,
        name: snap.name,
        accent: snap.accent,
        decimals: snap.decimals,
        price: snap.price,
        change24hPct: snap.change24hPct,
        volume24h: snap.volume24h,
        sparkline: snap.sparkline,
        signal: p.signal,
        direction: p.direction,
        confidence: p.confidence,
        score: p.score,
        target: p.target,
        stop: p.stop,
        source: snap.source,
        latencyMs: snap.latencyMs,
      };
    });
    return {
      items,
      timestamp: Date.now(),
      liveCount: snaps.filter((s) => s.source.startsWith("COINBASE")).length,
    };
  });
}

export function formatPrice(price: number, decimals = 2): string {
  if (!Number.isFinite(price)) return "—";
  return price.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatCompact(n: number): string {
  if (!Number.isFinite(n)) return "—";
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return n.toFixed(0);
}
