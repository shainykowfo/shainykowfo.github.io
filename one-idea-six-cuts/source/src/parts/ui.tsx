import React, { useLayoutEffect, useRef } from "react";
import { useCurrentFrame } from "remotion";
import { C, DISPLAY, Line, TEXT, ramp, useStage } from "../lib";
import { Wheel } from "./Wheel";

/** Text the QA pass measures. In qa mode every visible box is logged and compared with the safe area. */
export const T: React.FC<{ name: string; qa?: boolean; style?: React.CSSProperties; children: React.ReactNode }> = ({ name, qa, style, children }) => {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useCurrentFrame();
  useLayoutEffect(() => {
    if (!qa || !ref.current) return;
    const range = document.createRange();
    range.selectNodeContents(ref.current);
    const r = range.getBoundingClientRect(), o0 = ref.current.closest("[data-stage]")!.getBoundingClientRect();
    const b = { left: r.left - o0.left, right: r.right - o0.left, top: r.top - o0.top, bottom: r.bottom - o0.top, width: r.width }; // Remotion parks the stage off-screen while a tab warms up
    let o = 1;
    for (let e: HTMLElement | null = ref.current; e; e = e.parentElement) o *= Number(getComputedStyle(e).opacity);
    if (o > 0.6 && b.width > 2) console.log("QA " + JSON.stringify({ frame, name, x: b.left, y: b.top, r: b.right, b: b.bottom, size: parseFloat(getComputedStyle(ref.current).fontSize), font: getComputedStyle(ref.current).fontFamily }));
  });
  return <div ref={ref} style={style}>{children}</div>;
};

/** Big display type that rises out of its own baseline. */
export const Head: React.FC<{ name: string; qa?: boolean; at: number; to?: number; size: number; color?: string; children: React.ReactNode; style?: React.CSSProperties }> = ({ name, qa, at, to = 1e9, size, color = C.ink, children, style }) => {
  const { t } = useStage();
  if (t < at || t > to + 0.25) return null;
  const a = ramp(t, at, 0.42), z = ramp(t, to, 0.2);
  return (
    <div style={{ overflow: "hidden", padding: `${size * 0.08}px ${size * 0.06}px`, margin: `0 ${-size * 0.06}px`, ...style }}>
      <T name={name} qa={qa && a > 0.98 && z === 0} style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: size, lineHeight: 1.02, letterSpacing: "-0.035em", color, transform: `translateY(${(1 - a) * 112 - z * 112}%)`, whiteSpace: "nowrap" }}>
        {children}
      </T>
    </div>
  );
};

/** Break a line into caption cards: first at punctuation, then into parts of similar length, so no word is left alone. */
const groups = (l: Line, max: number) => {
  const parts: Line["words"][] = [[]];
  for (const w of l.words) { parts[parts.length - 1].push(w); if (/[.,]$/.test(w.w)) parts.push([]); }
  return parts.filter((x) => x.length).flatMap((x) => {
    const len = (q: Line["words"]) => q.map((w) => w.w).join(" ").length, n = Math.ceil(len(x) / max), goal = len(x) / n, g: Line["words"][] = [[]];
    for (const w of x) { const cur = g[g.length - 1]; if (cur.length && g.length < n && len([...cur, w]) > goal + 3) g.push([w]); else cur.push(w); }
    return g;
  });
};

/** Burned-in captions, timed to the spoken word. */
export const Captions: React.FC<{ lines: Line[]; qa?: boolean; hideAfter?: number }> = ({ lines, qa, hideAfter = 1e9 }) => {
  const { t, tall, safe, u } = useStage();
  if (t > hideAfter) return null;
  const all = lines.flatMap((l) => groups(l, tall ? 25 : 36));
  const i = all.findIndex((g, k) => t >= g[0].s - 0.06 && t < Math.min((all[k + 1]?.[0].s ?? 1e9) - 0.06, g[g.length - 1].e + 0.5));
  if (i < 0) return null;
  const g = all[i], size = (tall ? 60 : 50) * u, pop = ramp(t, g[0].s - 0.06, 0.16);
  return (
    <div style={{ position: "absolute", left: safe.x, width: safe.w, bottom: `calc(100% - ${safe.b}px)`, display: "flex", justifyContent: "center", transform: `translateY(${(1 - pop) * 14}px)` }}>
      <T name="caption" qa={qa} style={{ background: C.ink, color: C.paper, fontFamily: TEXT, fontWeight: 800, fontSize: size, lineHeight: 1.1, letterSpacing: "-0.01em", padding: `${size * 0.24}px ${size * 0.42}px`, whiteSpace: "nowrap" }}>
        {g.map((w, k) => (
          <span key={k} style={{ color: t >= w.s - 0.03 && t < (g[k + 1]?.s ?? w.e + 0.4) - 0.03 ? C.yellow : C.paper }}>{w.w + (k < g.length - 1 ? " " : "")}</span>
        ))}
      </T>
    </div>
  );
};

/** Always on screen: what is code-made and what is AI. */
export const Label: React.FC<{ qa?: boolean; voice?: boolean }> = ({ qa, voice }) => {
  const { safe, u } = useStage();
  return (
    <div style={{ position: "absolute", left: safe.x, top: safe.y }}>
      <T name="label" qa={qa} style={{ background: C.ink, color: C.paper, padding: `${7 * u}px ${14 * u}px`, fontFamily: TEXT, fontWeight: 600, fontSize: 30 * u, whiteSpace: "nowrap" }}>
        {voice ? "Made in code. AI voice." : "Made in code. No AI voice."}
      </T>
    </div>
  );
};

/** The mark: a spoke key, turned a quarter. k = 0..1 turns it. */
export const Mark: React.FC<{ size: number; k?: number; ink?: string; hot?: string }> = ({ size, k = 1, ink = C.ink, hot = C.red }) => (
  <svg width={size} height={size} viewBox="-50 -50 100 100">
    <circle r="44" fill="none" stroke={ink} strokeWidth="9" />
    <path d={arc(44, -90, -90 + 90 * Math.max(0.001, k))} fill="none" stroke={hot} strokeWidth="9" />
    <g transform={`rotate(${45 + 90 * k})`}><rect x="-13" y="-13" width="26" height="26" fill={ink} /></g>
  </svg>
);
export const arc = (r: number, a: number, b: number) => {
  const p = (d: number) => `${r * Math.cos((d * Math.PI) / 180)} ${r * Math.sin((d * Math.PI) / 180)}`;
  return `M${p(a)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${p(b)}`;
};

export const EndCard: React.FC<{ at: number; qa?: boolean; line: string; bg?: string }> = ({ at, qa, line, bg = C.yellow }) => {
  const { t, W, H, tall, u, safe } = useStage();
  if (t < at) return null;
  const k = ramp(t, at, 0.5), size = (tall ? 112 : 132) * u;
  return (
    <div style={{ position: "absolute", inset: 0, background: bg, clipPath: `circle(${k * 76}% at 50% 50%)`, display: "flex", flexDirection: "column", justifyContent: tall ? "flex-start" : "center", paddingTop: tall ? safe.y + 120 * u : 0, paddingLeft: safe.x, width: W, height: H, boxSizing: "border-box" }}>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <g transform={`translate(${tall ? W * 0.74 : W * 0.8} ${tall ? H * 0.95 : H * 0.62}) scale(${(tall ? 6.4 : 5.2) * u})`}><Wheel rot={(t - at) * 46} /></g>
      </svg>
      <Mark size={150 * u} k={ramp(t, at + 0.3, 0.5)} />
      <div style={{ height: 34 * u }} />
      <Head name="end-name" qa={qa} at={at + 0.12} size={size}>Quarter</Head>
      <Head name="end-name2" qa={qa} at={at + 0.2} size={size}>Turn</Head>
      <T name="end-line" qa={qa && t > at + 0.8} style={{ fontFamily: TEXT, fontWeight: 800, fontSize: 52 * u, color: C.ink, position: "relative", marginTop: 18 * u, opacity: ramp(t, at + 0.4, 0.3), whiteSpace: "nowrap" }}>{line}</T>
      <T name="end-note" qa={qa && t > at + 0.8} style={{ fontFamily: TEXT, fontWeight: 600, fontSize: 30 * u, color: C.ink, position: "relative", marginTop: 14 * u, opacity: ramp(t, at + 0.55, 0.3), whiteSpace: "nowrap" }}>Fictional brand, made as a sample.</T>
    </div>
  );
};
