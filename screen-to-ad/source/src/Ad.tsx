import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Audio, staticFile } from "remotion";
import * as THREE from "three";
import { AD, C, DISPLAY, Line, Q, UI, ramp, useStage } from "./lib";
import { Scene } from "./Scene";

const HEADS: [string, string, string[]][] = [["", "walk", ["Lecture", "at 9:00."]], ["walk", "ring", ["Nearest", "first."]], ["ring", "tour", ["Six", "minutes."]], ["tour", "desk", ["Two taps."]], ["desk", "end", ["Same", "second."]]];

const Rise: React.FC<{ at: number; to?: number; size: number; color?: string; children: React.ReactNode }> = ({ at, to = 1e9, size, color = C.ink, children }) => {
  const { t } = useStage();
  if (t < at || t > to + 0.2) return null;
  return <div style={{ overflow: "hidden", height: size * 1.28, margin: `0 0 ${-size * 0.34}px` }}><div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: size, lineHeight: 1.05, letterSpacing: "-0.045em", color, whiteSpace: "nowrap", transform: `translateY(${(1 - ramp(t, at, 0.45)) * 110 - ramp(t, to, 0.2) * 110}%)` }}>{children}</div></div>;
};

const cards = (l: Line, max: number) => {
  const g: Line["words"][] = [[]]; const len = (q: Line["words"]) => q.map((w) => w.w).join(" ").length, n = Math.ceil(len(l.words) / max), goal = len(l.words) / n;
  for (const w of l.words) { const c = g[g.length - 1]; if (c.length && g.length < n && len([...c, w]) > goal + 3) g.push([w]); else c.push(w); }
  return g;
};
const Captions: React.FC = () => {
  const { t, tall, x, w, b, u } = useStage(), all = AD.lines.flatMap((l) => cards(l, tall ? 24 : 40));
  const i = all.findIndex((g, k) => t >= g[0].s - 0.06 && t < Math.min((all[k + 1]?.[0].s ?? 1e9) - 0.06, g[g.length - 1].e + 0.4));
  if (i < 0 || t > Q.end) return null;
  const g = all[i], size = (tall ? 58 : 46) * u;
  return <div style={{ position: "absolute", left: x, width: w, top: b - size * 1.6, display: "flex", justifyContent: tall ? "center" : "flex-start" }}><div style={{ background: C.ink, borderRadius: 14 * u, padding: `${size * 0.22}px ${size * 0.45}px`, fontFamily: UI, fontWeight: 800, fontSize: size, lineHeight: 1.15, letterSpacing: "-0.015em", whiteSpace: "nowrap" }}>{g.map((q, k) => <span key={k} style={{ color: t >= q.s - 0.03 && t < (g[k + 1]?.s ?? q.e + 0.4) - 0.03 ? C.sun : "#fff" }}>{q.w + (k < g.length - 1 ? " " : "")}</span>)}</div></div>;
};

export const Ad: React.FC = () => {
  const { t, W, H, tall, u, x, y, b } = useStage(), end = ramp(t, Q.end, 0.5), size = (tall ? 178 : 150) * u;
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#79B6EA 0%, #C7E0EF 34%, #FBE3C8 60%)" }}>
      <Audio src={staticFile("audio/ad.wav")} />
      {end < 1 && <ThreeCanvas width={W} height={H} shadows={{ type: THREE.PCFShadowMap }} gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1 }} camera={{ fov: 36, near: 0.1, far: 60, position: [0, 2, 8] }} style={{ position: "absolute", inset: 0 }}><Scene t={t} tall={tall} W={W} H={H} /></ThreeCanvas>}
      <div style={{ position: "absolute", left: x, top: y }}>
        <div style={{ fontFamily: UI, fontWeight: 700, fontSize: 30 * u, color: C.ink, marginBottom: 10 * u }}>{end > 0 ? "" : "Fictional app. AI voice."}</div>
        {HEADS.map(([a, z, words]) => <div key={z} style={{ position: "absolute", top: 46 * u }}>{(tall && a ? [words.join(" ")] : words).map((s, j) => <Rise key={s} at={(a ? Q[a] : 0.05) + 0.12 + j * 0.08} to={Q[z] - 0.1} size={tall && a ? 150 * u : size}>{s}</Rise>)}</div>)}
      </div>
      <Captions />
      {end > 0 && <AbsoluteFill style={{ background: C.coral, clipPath: `circle(${end * 125}% at ${tall ? "50% 72%" : "68% 60%"})` }}>
        <div style={{ position: "absolute", left: x, top: tall ? H * 0.36 : H * 0.3 }}>
          <Rise at={Q.end + 0.12} size={(tall ? 250 : 300) * u} color="#fff">Walkup</Rise>
          <div style={{ marginTop: 30 * u, fontFamily: UI, fontWeight: 700, fontSize: (tall ? 66 : 64) * u, letterSpacing: "-0.025em", color: "#fff", opacity: ramp(t, Q.end + 0.5, 0.35) }}>Sleep a little longer.</div>
          <div style={{ marginTop: 26 * u, fontFamily: UI, fontWeight: 600, fontSize: 32 * u, color: "#fff", opacity: ramp(t, Q.end + 0.8, 0.35) }}>Fictional app, made as a sample. AI voice.</div>
        </div>
      </AbsoluteFill>}
    </AbsoluteFill>
  );
};
