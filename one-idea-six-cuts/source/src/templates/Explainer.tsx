import React from "react";
import { AbsoluteFill, Audio, staticFile } from "remotion";
import { C, DATA, inOut, line, mix, out, ramp, useStage } from "../lib";
import { Captions, EndCard, Head, Label, T } from "../parts/ui";
import { Wheel, ring } from "../parts/Wheel";

/** Myth, cause, fix, proof. Front view turns edge-on so the wobble becomes something you can measure. */
export const Explainer: React.FC<{ id: string; qa?: boolean }> = ({ id, qa }) => {
  const d = DATA[id], c = d.cues, { t, W, H, tall, safe, u } = useStage();
  const S = line(d, "string").start - 0.3, E = c.drift as number, P = line(d, "paper").start - 0.15, tune = line(d, "tune").start;
  const dark = ramp(t, S, 0.45, inOut), edge = ramp(t, E, 0.7, inOut), sheets = ramp(t, P, 0.5, inOut);

  // Hook: rolls in, yaws in time with the brake rub, then stops dead on "out of tune".
  const roll = ramp(t, 0, tune + 0.15, out), yaw = t < tune ? Math.cos(((t - 0.12) / 0.44) * Math.PI * 2) * (1 - ramp(t, tune - 0.1, 0.15)) : 0;
  const R0 = (tall ? 5.6 : 5.0) * u, zoom = mix(1, tall ? 1.24 : 1.5, ramp(t, S, 1.1, inOut));
  const cx = tall ? W * 0.5 : mix(W * 0.74, W * 0.74, dark), cy = tall ? mix(H * 0.735, H * 0.62, dark) : mix(H * 0.56, H * 0.62, dark);
  const rot = mix(-200, 0, roll) + Math.max(0, t - S) * 7;

  const hits: Record<number, any> = {};
  if (t >= tune && t < S + 0.3) for (let i = 0; i < 32; i++) hits[i] = ring(t, tune - 0.1 + (i % 5) * 0.02, 2.2, 0.35, 8 + (i % 3));
  const PICK = [28, 30, 0, 2, 4, 6, 8, 10];
  (c.plucks as number[]).forEach((p, i) => { if (t >= p) hits[PICK[i]] = { ...ring(t, p, 2.6, 0.4), color: t - p < 1.2 || t < c.slack ? C.yellow : C.steel, w: 1.3 }; });
  if (t >= c.slack) hits[2] = { ...ring(t, c.slack, 5, 0.5, 5), color: C.red, w: 1.9, amp: ring(t, c.slack, 5, 0.5, 5).amp + 2.2 * ramp(t, c.slack, 0.3) };

  // Edge-on: amplitude in mm falls one step per quarter turn.
  const MM = [1.8, 1.4, 1.0, 0.7, 0.5, 0.4];
  const done = (c.turns as number[]).filter((x) => t >= x).length, k = done ? ramp(t, c.turns[done - 1], 0.3) : 1;
  const mm = done ? mix(MM[done - 1], MM[done], k) : MM[0], px = 74 * u;
  const sway = Math.sin((t - E) * Math.PI * 2 * 1.35) * mm * px;
  const eh = (tall ? 720 : 760) * u, ew = 104 * u, ex = tall ? W * 0.5 : W * 0.7, ey = tall ? H * 0.545 : H * 0.5, arm = 330 * u, stand = 1 - ramp(t, E + 0.4, 0.55), fy = ey + eh * 0.27, gap = ew / 2 + 16 * u + mm * px;

  return (
    <AbsoluteFill data-stage style={{ background: C.yellow, overflow: "hidden" }}>
      <Audio src={staticFile(`audio/${id}.wav`)} />
      {dark > 0 && edge < 1 && <div style={{ position: "absolute", inset: 0, background: C.ink, transform: `translateY(${(1 - dark) * 100 - edge * 100}%)` }} />}

      {edge < 1 && (
        <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
          <g transform={`translate(${mix(cx, ex, edge) + (1 - roll) * W * 0.9} ${mix(cy, ey, edge)}) rotate(${yaw * 2.4}) scale(${R0 * mix(zoom, tall ? 0.7 : 0.7, edge) * (1 - 0.10 * (yaw + 1) / 2 * (t < tune ? 1 : 0)) * mix(1, 0.07, edge)} ${R0 * mix(zoom, 0.7, edge)})`}>
            <Wheel rot={rot} hits={hits} line={dark > 0.5 && edge < 0.6 ? C.steel : C.ink} tyre={dark > 0.5 && edge < 0.6 ? "#000" : C.ink} />
          </g>
        </svg>
      )}

      {edge >= 1 && (
        <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
          {/* the truing stand rises and takes the axle */}
          <g transform={`translate(0 ${stand * H})`}>
            {[-1, 1].map((q) => <rect key={q} x={ex + q * arm - 27 * u} y={ey - 46 * u} width={54 * u} height={H} fill={C.ink} />)}
          </g>
          <rect x={ex - arm} y={ey - 13 * u} width={arm * 2} height={26 * u} fill={C.steel} stroke={C.ink} strokeWidth={4 * u} opacity={1 - stand} />
          <rect x={ex - 150 * u} y={ey - 34 * u} width={300 * u} height={68 * u} fill={C.steel} stroke={C.ink} strokeWidth={5 * u} />
          {[-1, 1].map((q) => (
            <g key={q} stroke={C.ink} strokeWidth={4 * u}>
              {[-0.42, -0.3, 0.3, 0.42].map((v) => <line key={v} x1={ex + q * 138 * u} y1={ey + v * 60 * u} x2={ex + sway} y2={ey + v * eh} />)}
              <rect x={ex + q * 138 * u - 9 * u} y={ey - 62 * u} width={18 * u} height={124 * u} fill={C.ink} />
            </g>
          ))}
          <path d={`M${ex - 20 * u} ${ey - eh * 0.5 - 52 * u}h${40 * u}l${-20 * u} ${30 * u}z`} fill={C.ink} />
          <g transform={`translate(${ex + sway * (1 - sheets)} ${ey})`}>
            <rect x={-ew / 2} y={-eh / 2} width={ew} height={eh} rx={ew / 2} fill={C.ink} />
            <rect x={-ew * 0.36} y={-eh / 2 + ew * 0.6} width={ew * 0.72} height={eh - ew * 1.2} fill={C.tan} />
            <rect x={-ew * 0.24} y={-eh / 2 + ew * 0.95} width={ew * 0.48} height={eh - ew * 1.9} fill={C.steel} />
            {Array.from({ length: 11 }, (_, i) => { const y = (((i / 11 + t * 0.35) % 1) - 0.5) * (eh - ew * 2.2); return <rect key={i} x={-ew * 0.05} y={y - 9 * u} width={ew * 0.1} height={18 * u} fill={C.ink} />; })}
          </g>
          {/* feelers: red while the rim still reaches them */}
          {[-1, 1].map((s) => {
            const touch = s * sway > mm * px * 0.85 && mm > 0.55;
            return (
              <g key={s} transform={`translate(0 ${stand * H})`} fill={touch ? C.red : C.ink}>
                <rect x={s > 0 ? ex + gap : ex - arm} y={fy - 15 * u} width={arm - gap} height={30 * u} />
                <rect x={ex + s * gap - 14 * u} y={fy - 58 * u} width={28 * u} height={116 * u} />
              </g>
            );
          })}
        </svg>
      )}

      {/* five sheets, one after another */}
      {sheets > 0 && (
        <div style={{ position: "absolute", inset: 0, background: C.paper, transform: `translateY(${(1 - sheets) * 100}%)` }}>
          <svg width={W} height={H}>
            {(c.sheets as number[]).map((s, i) => {
              const a = ramp(t, s, 0.24), w = (tall ? 860 : 900) * u, x = tall ? W / 2 - w / 2 : W * 0.46, y = (tall ? H * 0.56 : H * 0.6) - i * 52 * u;
              return <g key={i} transform={`translate(${x + (1 - a) * W * 0.8 * (i % 2 ? 1 : -1)} ${y}) rotate(${(1 - a) * (i % 2 ? 7 : -7)})`} opacity={a > 0 ? 1 : 0}><path d={`M${120 * u} 0H${w}L${w - 120 * u} ${150 * u}H0Z`} fill="#fff" stroke={C.ink} strokeWidth={7 * u} strokeLinejoin="round" /></g>;
            })}
          </svg>
        </div>
      )}

      {/* type */}
      <div style={{ position: "absolute", left: safe.x, top: safe.y + 64 * u }}>
        {t < S + 0.2 && (tall ? (
          <>
            <Head name="h1" qa={qa} at={0.1} to={S - 0.1} size={150 * u}>Not bent.</Head>
            <Head name="h2" qa={qa} at={tune - 0.05} to={S - 0.05} size={150 * u}>Out of</Head>
            <Head name="h3" qa={qa} at={tune + 0.1} to={S} size={150 * u}>tune.</Head>
          </>
        ) : (
          <>
            <Head name="h1" qa={qa} at={0.1} to={S - 0.1} size={138 * u}>Not bent.</Head>
            <Head name="h2" qa={qa} at={tune - 0.05} to={S - 0.05} size={138 * u}>Out of</Head>
            <Head name="h3" qa={qa} at={tune + 0.1} to={S} size={138 * u}>tune.</Head>
          </>
        ))}
        {t > c.slack - 0.1 && t < E + 0.3 && <Head name="h4" qa={qa} at={c.slack} to={E + 0.1} size={(tall ? 150 : 138) * u} color={C.red}>Slack.</Head>}
        {t > E + 0.5 && t < P + 0.2 && (
          <>
            <Head name="mm" qa={qa} at={E + 0.55} to={P - 0.05} size={(tall ? 170 : 150) * u}>{mm.toFixed(1)} mm</Head>
            <T name="mm-note" qa={qa && t > E + 1.4 && t < P} style={{ fontFamily: "Archivo", fontWeight: 800, fontSize: 46 * u, color: C.ink, opacity: ramp(t, E + 0.8, 0.3) * (1 - ramp(t, P - 0.1, 0.15)) }}>{done === 0 ? "side to side" : `quarter turn × ${done}`}</T>
          </>
        )}
        {t > P && <Head name="h5" qa={qa} at={P + 0.25} size={(tall ? 170 : 150) * u}>0.5 mm</Head>}
      </div>

      {t < c.end + 0.5 && <Label qa={qa} voice />}
      <Captions lines={d.lines} qa={qa} hideAfter={c.end} />
      <EndCard at={c.end} qa={qa} line="Wheels trued by ear and by gauge." />
    </AbsoluteFill>
  );
};
