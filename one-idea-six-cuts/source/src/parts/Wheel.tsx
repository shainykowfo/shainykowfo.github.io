import React from "react";
import { C } from "../lib";

const D = Math.PI / 180;
export const SPOKES = 32;

/** A real 32-spoke, three-cross lacing: each spoke leaves the hub sideways and crosses three others. */
export const lacing = (rim: number, hub: number) =>
  Array.from({ length: SPOKES }, (_, i) => {
    const a = (i * 360) / SPOKES - 90, h = a + (Math.floor(i / 2) % 2 ? 58 : -58);
    return { hx: hub * Math.cos(h * D), hy: hub * Math.sin(h * D), rx: rim * Math.cos(a * D), ry: rim * Math.sin(a * D), near: i % 2 === 0 };
  });

/** One spoke as a string. amp bends it, blur draws the lens a vibrating string makes. */
export const Spoke: React.FC<{ x1: number; y1: number; x2: number; y2: number; amp?: number; blur?: number; color: string; w: number }> = ({ x1, y1, x2, y2, amp = 0, blur = 0, color, w }) => {
  const L = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / L, ny = (x2 - x1) / L, mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  const q = (a: number) => `Q${mx + nx * a * 2} ${my + ny * a * 2} ${x2} ${y2}`;
  return (
    <g strokeLinecap="round">
      {blur > 0.4 && <path d={`M${x1} ${y1}${q(blur)}Q${mx - nx * blur * 2} ${my - ny * blur * 2} ${x1} ${y1}Z`} fill={color} opacity={0.35} />}
      <path d={`M${x1} ${y1}${q(amp)}`} fill="none" stroke={color} strokeWidth={w} />
    </g>
  );
};

type Hit = { amp: number; blur: number; color?: string; w?: number };
/** Front view, radius 100. hits[i] animates single spokes. */
export const Wheel: React.FC<{ rot?: number; hits?: Record<number, Hit>; line?: string; tyre?: string; wall?: string; rim?: string }> = ({ rot = 0, hits = {}, line = C.ink, tyre = C.ink, wall = C.tan, rim = C.steel }) => {
  const all = lacing(84, 9);
  return (
    <g transform={`rotate(${rot})`}>
      <circle r="96" fill="none" stroke={tyre} strokeWidth="7" />
      <circle r="91" fill="none" stroke={wall} strokeWidth="4.5" />
      <circle r="86" fill="none" stroke={rim} strokeWidth="6" />
      <circle r="83" fill="none" stroke={line} strokeWidth="0.7" />
      {all.map((s, i) => { const h = hits[i]; return <Spoke key={i} x1={s.hx} y1={s.hy} x2={s.rx} y2={s.ry} amp={h?.amp} blur={h?.blur} color={h?.color ?? line} w={h?.w ?? 0.75} />; })}
      {all.map((s, i) => <rect key={i} x={-0.9} y={-2.4} width={1.8} height={4.8} fill={hits[i]?.color ?? line} transform={`translate(${s.rx} ${s.ry}) rotate(${(i * 360) / SPOKES})`} />)}
      <circle r="11.5" fill={rim} stroke={line} strokeWidth="1.2" />
      <circle r="4.2" fill={line} />
      <rect x="-1.2" y="70" width="2.4" height="13" fill={line} />
    </g>
  );
};

/** How a plucked string moves: amp for the drawn line, blur for its envelope. */
export const ring = (t: number, at: number, a: number, decay: number, hz = 9): Hit => {
  const k = t - at;
  if (k < 0 || k > decay * 5) return { amp: 0, blur: 0 };
  const e = a * Math.exp(-k / decay);
  return { amp: e * Math.sin(k * hz * 2 * Math.PI), blur: e };
};
