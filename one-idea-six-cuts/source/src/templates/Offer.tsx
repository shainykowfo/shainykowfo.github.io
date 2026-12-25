import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Audio, staticFile } from "remotion";
import { C, DATA, inOut, mix, out, ramp, useStage } from "../lib";
import { Captions, EndCard, Head, Label } from "../parts/ui";
import { Studio, Wheel3D } from "../parts/Wheel3D";

// One beat per spoken line: ground colour, type colour, words, and where the camera has the wheel.
const BEATS = [
  { bg: C.yellow, fg: C.ink, words: ["Every", "Wed."], cam: { x: 0.1, y: -0.35, yt: -1.12, xw: 0, s: 1.0, ry: -0.55, rx: 0.1 } },
  { bg: C.red, fg: C.paper, words: ["In by", "10."], cam: { x: 0.9, y: -0.5, yt: -1.95, xw: 0, s: 1.5, ry: 0.75, rx: -0.12 } },
  { bg: C.paper, fg: C.ink, words: ["Out by", "5."], cam: { x: -0.1, y: -0.6, yt: -1.72, xw: 0, s: 1.35, ry: -1.12, rx: 0.05 } },
  { bg: C.yellow, fg: C.ink, words: ["$30", "a wheel."], cam: { x: 0.0, y: -0.45, yt: -1.32, xw: 0.95, s: 1.0, ry: 0.0, rx: 0 } },
];

/** An offer in four beats and a sign-off. The wheel passes in front of the type. */
export const Offer: React.FC<{ id: string; qa?: boolean }> = ({ id, qa }) => {
  const d = DATA[id], c = d.cues, { t, W, H, tall, safe, u } = useStage();
  const hits = c.hits as number[], i = Math.max(0, hits.slice(0, 4).filter((h) => t >= h).length - 1);
  const at = i === 0 ? 0 : hits[i], b = BEATS[i], p = BEATS[Math.max(0, i - 1)], k = i === 0 ? 1 : ramp(t, at, 0.55, inOut);
  const g = (n: keyof typeof b.cam) => mix(p.cam[n], b.cam[n], k), intro = ramp(t, 0, 0.7), size = (tall ? 178 : 190) * u;
  const spin = -t * 1.1 - (1 - ramp(t, at, 0.9, out)) * 1.4, kx = tall ? 0.55 : 1, scale = (tall ? 0.92 : 1.02) * g("s");

  return (
    <AbsoluteFill data-stage style={{ background: p.bg, overflow: "hidden" }}>
      <Audio src={staticFile(`audio/${id}.wav`)} />
      <div style={{ position: "absolute", inset: 0, background: b.bg, clipPath: i === 0 ? undefined : i % 2 ? `inset(0 0 ${(1 - k) * 100}% 0)` : `inset(${(1 - k) * 100}% 0 0 0)` }} />
      <div style={{ position: "absolute", left: safe.x, top: safe.y + 64 * u }}>
        {b.words.map((w, j) => <Head key={i + w} name={`beat${i}-${j}`} qa={qa} at={at + 0.06 + j * 0.09} size={size} color={b.fg}>{w}</Head>)}
      </div>
      <ThreeCanvas width={W} height={H} camera={{ fov: 30, position: [0, 0, 9] }} style={{ position: "absolute", inset: 0 }} gl={{ antialias: true, alpha: true }}>
        <Studio />
        <directionalLight position={[3, 5, 6]} intensity={2.1} />
        <directionalLight position={[-5, -2, 3]} intensity={0.7} />
        <group position={[g("x") * kx + (tall ? 0 : 1.55 + g("xw")), (tall ? g("yt") : g("y") * 0.35) - (1 - intro) * 5, 0]} rotation={[g("rx"), g("ry") + Math.sin(t * 0.8) * 0.05, 0]} scale={scale}>
          <Wheel3D spin={spin} />
        </group>
      </ThreeCanvas>
      <Label qa={qa} voice />
      <Captions lines={d.lines} qa={qa} hideAfter={c.end - 0.05} />
      <EndCard at={c.end} qa={qa} line="We'll get it straight." bg={C.paper} />
    </AbsoluteFill>
  );
};
