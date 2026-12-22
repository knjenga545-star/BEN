"use client";

import type { ReactNode } from "react";
import type { Signal } from "@/lib/types";

export function NeuralCore({ size = 150, label = "SYNC" }: { size?: number; label?: string }) {
  const cx = size / 2;
  const cy = size / 2;
  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="overflow-visible">
        <defs>
          <radialGradient id="coreGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#00f0ff" stopOpacity="0.45" />
            <stop offset="60%" stopColor="#a855f7" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#00f0ff" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="coreRing" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#00f0ff" />
            <stop offset="50%" stopColor="#a855f7" />
            <stop offset="100%" stopColor="#00ffa3" />
          </linearGradient>
        </defs>
        <circle cx={cx} cy={cy} r={size * 0.46} fill="url(#coreGlow)" className="animate-pulse-glow" />
        <g className="animate-spin-slow" style={{ transformOrigin: `${cx}px ${cy}px` }}>
          <circle
            cx={cx}
            cy={cy}
            r={size * 0.43}
            fill="none"
            stroke="url(#coreRing)"
            strokeWidth="1.2"
            strokeDasharray="28 14 6 12"
            opacity="0.8"
          />
          <circle cx={cx + size * 0.43} cy={cy} r="3" fill="#00f0ff" />
          <circle cx={cx - size * 0.43} cy={cy} r="2" fill="#a855f7" />
        </g>
        <g className="animate-spin-reverse" style={{ transformOrigin: `${cx}px ${cy}px` }}>
          <circle
            cx={cx}
            cy={cy}
            r={size * 0.34}
            fill="none"
            stroke="#00f0ff"
            strokeWidth="1"
            strokeDasharray="4 8"
            opacity="0.65"
          />
          <path
            d={`M ${cx - size * 0.34} ${cy} A ${size * 0.34} ${size * 0.34} 0 0 1 ${cx} ${cy - size * 0.34}`}
            fill="none"
            stroke="#00ffa3"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </g>
        <polygon
          points={hexPoints(cx, cy, size * 0.23)}
          fill="rgba(0,240,255,0.06)"
          stroke="#00f0ff"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <polygon
          points={hexPoints(cx, cy, size * 0.185)}
          fill="none"
          stroke="#a855f7"
          strokeWidth="0.9"
          opacity="0.85"
        />
        {[0, 60, 120, 180, 240, 300].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          return (
            <line
              key={deg}
              x1={cx + Math.cos(rad) * size * 0.185}
              y1={cy + Math.sin(rad) * size * 0.185}
              x2={cx + Math.cos(rad) * size * 0.23}
              y2={cy + Math.sin(rad) * size * 0.23}
              stroke="#00f0ff"
              strokeWidth="0.8"
              opacity="0.6"
            />
          );
        })}
        <text
          x={cx}
          y={cy + size * 0.035}
          textAnchor="middle"
          fill="#e8fdff"
          fontSize={size * 0.14}
          fontWeight="800"
          letterSpacing="0.12em"
          className="font-display"
          style={{ filter: "drop-shadow(0 0 8px rgba(0,240,255,0.8))" }}
        >
          BEN
        </text>
      </svg>
      <div
        className="absolute font-mono-data text-[8px] tracking-[0.25em] text-cyan-300/70"
        style={{ bottom: -4 }}
      >
        {label}
      </div>
    </div>
  );
}

function hexPoints(cx: number, cy: number, r: number) {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i - Math.PI / 6;
    return `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
  }).join(" ");
}

export function Sparkline({
  data,
  width = 72,
  height = 26,
  color,
}: {
  data: number[];
  width?: number;
  height?: number;
  color: string;
}) {
  if (!data.length) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) => {
    const x = (i / Math.max(1, data.length - 1)) * width;
    const y = height - 2 - ((v - min) / range) * (height - 4);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const fillPts = `0,${height} ${pts.join(" ")} ${width},${height}`;
  const id = `sp-${color.replace("#", "")}-${width}-${height}`;
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.32" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={fillPts} fill={`url(#${id})`} />
      <polyline
        points={pts.join(" ")}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ConfidenceRing({
  value,
  size = 86,
  color,
}: {
  value: number;
  size?: number;
  color: string;
}) {
  const r = size / 2 - 7;
  const circ = 2 * Math.PI * r;
  const dash = (Math.min(100, Math.max(0, value)) / 100) * circ;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="5" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="5"
          strokeDasharray={`${dash} ${circ}`}
          strokeLinecap="round"
          style={{ filter: `drop-shadow(0 0 8px ${color})`, transition: "stroke-dasharray 0.6s ease" }}
        />
      </svg>
      <div className="absolute flex flex-col items-center leading-none">
        <span className="font-mono-data text-xl font-bold text-white">{value}%</span>
        <span className="font-mono-data text-[7px] tracking-[0.2em] text-slate-400">CONF</span>
      </div>
    </div>
  );
}

export function SignalBadge({ signal, compact = false }: { signal: Signal; compact?: boolean }) {
  const styles: Record<Signal, string> = {
    "STRONG BUY": "text-emerald-300 border-emerald-400/50 bg-emerald-400/10 shadow-[0_0_12px_rgba(0,255,163,0.18)]",
    BUY: "text-cyan-300 border-cyan-400/45 bg-cyan-400/10",
    HOLD: "text-amber-300 border-amber-400/40 bg-amber-400/10",
    SELL: "text-rose-300 border-rose-400/45 bg-rose-400/10",
    "STRONG SELL": "text-rose-200 border-rose-400/60 bg-rose-500/15 shadow-[0_0_12px_rgba(255,61,113,0.2)]",
  };
  return (
    <span
      className={`inline-flex items-center justify-center rounded-md border font-mono-data font-semibold tracking-wider ${styles[signal]} ${
        compact ? "px-1.5 py-0.5 text-[9px]" : "px-2.5 py-1 text-[10px]"
      }`}
    >
      {compact && signal.startsWith("STRONG ") ? signal.replace("STRONG ", "S") : signal}
    </span>
  );
}

export function PanelTitle({
  eyebrow,
  title,
  right,
}: {
  eyebrow?: string;
  title: string;
  right?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-cyan-400/10">
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="h-3.5 w-[2px] rounded-full bg-cyan-400 shadow-[0_0_8px_#00f0ff]" />
        <div className="min-w-0">
          {eyebrow && <div className="label-xs leading-tight">{eyebrow}</div>}
          <h2 className="text-[12px] font-semibold tracking-[0.12em] text-slate-100 uppercase truncate">
            {title}
          </h2>
        </div>
      </div>
      {right}
    </div>
  );
}
