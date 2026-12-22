"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Candle, Prediction } from "@/lib/types";
import { formatPrice } from "@/lib/format";

function emaArr(values: number[], period: number) {
  const k = 2 / (period + 1);
  const out: number[] = [];
  values.forEach((v, i) => out.push(i === 0 ? v : v * k + out[i - 1] * (1 - k)));
  return out;
}

export function CandlestickChart({
  candles,
  prediction,
  decimals,
  granularity,
}: {
  candles: Candle[];
  prediction: Prediction | null;
  decimals: number;
  granularity: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(840);
  const [hover, setHover] = useState<number | null>(null);
  const height = 366;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width;
      if (w && w > 200) setWidth(Math.floor(w));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const view = useMemo(() => {
    const data = candles.slice(-78);
    if (!data.length) return null;
    const closes = data.map((c) => c.close);
    const e9 = emaArr(closes, 9);
    const e21 = emaArr(closes, 21);
    const lows = data.map((c) => c.low);
    const highs = data.map((c) => c.high);
    let min = Math.min(...lows);
    let max = Math.max(...highs);
    if (prediction) {
      min = Math.min(min, prediction.stop, prediction.target);
      max = Math.max(max, prediction.stop, prediction.target);
    }
    const pad = (max - min) * 0.08 || max * 0.005;
    min -= pad;
    max += pad;
    const maxVol = Math.max(...data.map((c) => c.volume), 1);

    const padLeft = 10;
    const padRight = 72;
    const padTop = 14;
    const priceBottom = height - 78;
    const volTop = height - 68;
    const volBottom = height - 28;
    const plotW = width - padLeft - padRight;
    const plotH = priceBottom - padTop;
    const step = plotW / data.length;
    const candleW = Math.max(2, Math.min(11, step * 0.62));

    const yPrice = (v: number) => padTop + ((max - v) / (max - min)) * plotH;
    const xIdx = (i: number) => padLeft + i * step + step / 2;

    return {
      data,
      e9,
      e21,
      min,
      max,
      maxVol,
      padLeft,
      padRight,
      padTop,
      priceBottom,
      volTop,
      volBottom,
      plotW,
      plotH,
      step,
      candleW,
      yPrice,
      xIdx,
    };
  }, [candles, prediction, width]);

  const hovered = hover !== null && view ? view.data[hover] : null;

  function handleMove(e: React.MouseEvent<SVGSVGElement>) {
    if (!view) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * width;
    const idx = Math.floor((x - view.padLeft) / view.step);
    setHover(idx >= 0 && idx < view.data.length ? idx : null);
  }

  if (!view) {
    return (
      <div className="flex h-[366px] items-center justify-center text-xs tracking-widest text-slate-500">
        INITIALIZING LIVE FEED...
      </div>
    );
  }

  const gridPrices = Array.from({ length: 5 }, (_, i) => view.min + ((view.max - view.min) * i) / 4).reverse();
  const linePath = (arr: number[]) =>
    arr.map((v, i) => `${i === 0 ? "M" : "L"} ${view.xIdx(i).toFixed(1)} ${view.yPrice(v).toFixed(1)}`).join(" ");
  const tfLabel = granularity >= 86400 ? "1D" : granularity >= 14400 ? "4H" : granularity >= 3600 ? "1H" : granularity >= 900 ? "15M" : "5M";

  return (
    <div ref={containerRef} className="relative w-full select-none">
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        onMouseMove={handleMove}
        onMouseLeave={() => setHover(null)}
        className="cursor-crosshair"
      >
        <defs>
          <linearGradient id="chartFade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#00f0ff" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#00f0ff" stopOpacity="0" />
          </linearGradient>
          <filter id="candleGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <rect x={view.padLeft} y={view.padTop} width={view.plotW} height={view.plotH} fill="url(#chartFade)" />

        {/* horizontal grid + price labels */}
        {gridPrices.map((p, i) => {
          const y = view.yPrice(p);
          return (
            <g key={i}>
              <line
                x1={view.padLeft}
                x2={width - view.padRight + 4}
                y1={y}
                y2={y}
                stroke="rgba(120,180,220,0.09)"
                strokeDasharray="3 5"
              />
              <text
                x={width - view.padRight + 10}
                y={y + 3.5}
                fill="#62809c"
                fontSize="9.5"
                className="font-mono-data"
              >
                {formatPrice(p, decimals)}
              </text>
            </g>
          );
        })}

        {/* vertical grid + time labels */}
        {view.data.map((c, i) => {
          if (i % Math.max(1, Math.floor(view.data.length / 6)) !== 0) return null;
          const x = view.xIdx(i);
          const dt = new Date(c.time * 1000);
          const label =
            granularity >= 86400
              ? dt.toLocaleDateString("en-US", { month: "short", day: "numeric" })
              : dt.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false });
          return (
            <g key={c.time}>
              <line x1={x} x2={x} y1={view.padTop} y2={view.priceBottom} stroke="rgba(120,180,220,0.06)" />
              <text x={x} y={height - 8} textAnchor="middle" fill="#4e6a85" fontSize="9" className="font-mono-data">
                {label}
              </text>
            </g>
          );
        })}

        {/* volume bars */}
        {view.data.map((c, i) => {
          const h = ((c.volume / view.maxVol) * (view.volBottom - view.volTop));
          const up = c.close >= c.open;
          return (
            <rect
              key={`v-${c.time}`}
              x={view.xIdx(i) - view.candleW / 2}
              y={view.volBottom - h}
              width={view.candleW}
              height={Math.max(1, h)}
              fill={up ? "rgba(0,255,163,0.28)" : "rgba(255,61,113,0.28)"}
              rx="0.8"
            />
          );
        })}

        {/* EMA overlays */}
        <path d={linePath(view.e9)} fill="none" stroke="#00f0ff" strokeWidth="1.25" opacity="0.82" />
        <path d={linePath(view.e21)} fill="none" stroke="#a855f7" strokeWidth="1.25" opacity="0.78" />

        {/* candles */}
        {view.data.map((c, i) => {
          const up = c.close >= c.open;
          const color = up ? "#00ffa3" : "#ff3d71";
          const x = view.xIdx(i);
          const yO = view.yPrice(c.open);
          const yC = view.yPrice(c.close);
          const yH = view.yPrice(c.high);
          const yL = view.yPrice(c.low);
          const bodyTop = Math.min(yO, yC);
          const bodyH = Math.max(1.5, Math.abs(yC - yO));
          const isLast = i === view.data.length - 1;
          return (
            <g key={c.time} filter={isLast ? "url(#candleGlow)" : undefined}>
              <line x1={x} x2={x} y1={yH} y2={yL} stroke={color} strokeWidth={isLast ? 1.5 : 1} opacity="0.85" />
              <rect
                x={x - view.candleW / 2}
                y={bodyTop}
                width={view.candleW}
                height={bodyH}
                fill={up ? color : color}
                fillOpacity={up ? 0.8 : 0.82}
                stroke={color}
                strokeWidth="0.6"
                rx="0.6"
              />
            </g>
          );
        })}

        {/* BEN target / entry / stop lines */}
        {prediction &&
          [
            { label: "BEN TARGET", value: prediction.target, color: "#00ffa3", dash: "5 4" },
            { label: "ENTRY", value: prediction.entry, color: "#00f0ff", dash: "2 4" },
            { label: "BEN STOP", value: prediction.stop, color: "#ff3d71", dash: "5 4" },
          ].map((lvl) => {
            const y = view.yPrice(lvl.value);
            if (y < view.padTop - 4 || y > view.priceBottom + 4) return null;
            return (
              <g key={lvl.label}>
                <line
                  x1={view.padLeft}
                  x2={width - view.padRight}
                  y1={y}
                  y2={y}
                  stroke={lvl.color}
                  strokeWidth="1"
                  strokeDasharray={lvl.dash}
                  opacity="0.75"
                />
                <rect
                  x={width - view.padRight + 2}
                  y={y - 7}
                  width={66}
                  height={14}
                  rx="3"
                  fill={lvl.color}
                  fillOpacity="0.16"
                  stroke={lvl.color}
                  strokeOpacity="0.5"
                  strokeWidth="0.6"
                />
                <text x={width - view.padRight + 6} y={y + 3} fill={lvl.color} fontSize="8" className="font-mono-data">
                  {formatPrice(lvl.value, decimals)}
                </text>
              </g>
            );
          })}

        {/* live price tag */}
        {(() => {
          const last = view.data[view.data.length - 1];
          const y = view.yPrice(last.close);
          return (
            <g>
              <circle cx={view.xIdx(view.data.length - 1)} cy={y} r="3.5" fill="#00f0ff" className="animate-pulse-glow" />
              <rect
                x={width - view.padRight + 2}
                y={y - 8}
                width={66}
                height={16}
                rx="3"
                fill="#00f0ff"
                stroke="#00f0ff"
                strokeWidth="0.5"
              />
              <text x={width - view.padRight + 6} y={y + 3.5} fill="#03121c" fontSize="9" fontWeight="700" className="font-mono-data">
                {formatPrice(last.close, decimals)}
              </text>
            </g>
          );
        })()}

        {/* crosshair */}
        {hover !== null && hovered && (
          <g pointerEvents="none">
            <line
              x1={view.xIdx(hover)}
              x2={view.xIdx(hover)}
              y1={view.padTop}
              y2={view.volBottom}
              stroke="rgba(0,240,255,0.45)"
              strokeDasharray="3 3"
            />
            <rect x={width - view.padRight + 2} y={view.yPrice(hovered.close) - 8} width={66} height={16} rx="3" fill="#16283d" stroke="#00f0ff" strokeWidth="0.6" />
            <text x={width - view.padRight + 6} y={view.yPrice(hovered.close) + 3.5} fill="#e8fdff" fontSize="9" className="font-mono-data">
              {formatPrice(hovered.close, decimals)}
            </text>
          </g>
        )}
      </svg>

      {/* Crosshair HUD */}
      {hover !== null && hovered && (
        <div className="pointer-events-none absolute left-3 top-2 rounded-lg border border-cyan-400/25 bg-[#040b18]/95 px-3 py-2 font-mono-data text-[10px] shadow-lg backdrop-blur">
          <div className="mb-1 flex items-center gap-3 text-slate-400">
            <span>{tfLabel} · {new Date(hovered.time * 1000).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false })}</span>
          </div>
          <div className="flex gap-3">
            <span>O <b className="text-slate-100">{formatPrice(hovered.open, decimals)}</b></span>
            <span>H <b className="text-emerald-300">{formatPrice(hovered.high, decimals)}</b></span>
            <span>L <b className="text-rose-300">{formatPrice(hovered.low, decimals)}</b></span>
            <span>C <b className="text-cyan-300">{formatPrice(hovered.close, decimals)}</b></span>
            <span>V <b className="text-violet-300">{hovered.volume.toFixed(2)}</b></span>
          </div>
        </div>
      )}

      {/* legend */}
      <div className="pointer-events-none absolute left-3 bottom-7 flex items-center gap-3 font-mono-data text-[9px] tracking-wider">
        <span className="flex items-center gap-1 text-cyan-300"><i className="h-[2px] w-3 bg-cyan-400 inline-block" /> EMA 9</span>
        <span className="flex items-center gap-1 text-violet-300"><i className="h-[2px] w-3 bg-violet-400 inline-block" /> EMA 21</span>
        <span className="flex items-center gap-1 text-slate-400">VOL</span>
      </div>
    </div>
  );
}
