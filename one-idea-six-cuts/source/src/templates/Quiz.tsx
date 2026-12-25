import React from "react";
import { AbsoluteFill, Audio, staticFile } from "remotion";
import { C, DATA, TEXT, inOut, mix, ramp, useStage } from "../lib";
import { EndCard, Head, Label, T } from "../parts/ui";
import { Spoke, ring } from "../parts/Wheel";

/** Sound first: eight spokes, one sounds wrong. Nothing on screen gives it away before the reveal. */
export const Quiz: React.FC<{ id: string; qa?: boolean }> = ({ id, qa }) => {
  const d = DATA[id], c = d.cues, { t, W, H, tall, safe, u } = useStage();
  const slack = c.slack as number, n = 8, R = c.reveal as number;
  const hx = tall ? W * 0.5 : W * 0.68, hy = tall ? H * 0.93 : H * 1.08, r1 = (tall ? 150 : 170) * u, r2 = tall ? H * 0.485 : H * 0.8, spread = tall ? 50 : 62;
  const fan = ramp(t, 0.6, 1.0), zoom = ramp(t, R, 0.7, inOut) * (1 - ramp(t, c.run[0] - 0.1, 0.5, inOut));
  const ang = (i: number) => (((i - (n - 1) / 2) / (n - 1)) * spread * fan - 90) * (Math.PI / 180);
  const taut = (c.turns as number[]).filter((x) => t >= x).length, bow = t < R ? 0 : [44, 26, 11, 0][taut] * u * ramp(t, R, 0.12);
  const fx = hx + r2 * 0.6 * Math.cos(ang(slack)), fy = hy + r2 * 0.6 * Math.sin(ang(slack)), z = 1 + zoom * (tall ? 0.25 : 0.08);

  const seg = (k: number) => { const h = ((tall ? 80 : 41) * Math.PI) / 180, r = r2 * k; return `M${hx - r * Math.sin(h)} ${hy - r * Math.cos(h)}A${r} ${r} 0 0 1 ${hx + r * Math.sin(h)} ${hy - r * Math.cos(h)}`; };

  return (
    <AbsoluteFill data-stage style={{ background: C.ink, overflow: "hidden" }}>
      <Audio src={staticFile(`audio/${id}.wav`)} />
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <g transform={`translate(${mix(0, W * (tall ? 0.5 : 0.71) - fx, zoom)} ${mix(0, H * (tall ? 0.66 : 0.62) - fy, zoom)}) translate(${fx} ${fy}) scale(${z}) translate(${-fx} ${-fy})`}>
          <path d={seg(1.03)} fill="none" stroke={C.steel} strokeWidth={46 * u} />
          <path d={seg(1.09)} fill="none" stroke={C.tan} strokeWidth={42 * u} />
          {Array.from({ length: n }, (_, i) => {
            const a = ang(i), x1 = hx + r1 * Math.cos(a), y1 = hy + r1 * Math.sin(a), x2 = hx + r2 * Math.cos(a), y2 = hy + r2 * Math.sin(a);
            const last = [c.pass1[i], c.pass2[i], c.run[i]].filter((p: number) => t >= p).pop();
            const v = last === undefined ? { amp: 0, blur: 0 } : ring(t, last, 24 * u, 0.3, 10), hot = last !== undefined && t - last < 0.32;
            const isS = i === slack && t >= R, rv = isS ? ring(t, R, 60 * u, 0.4, 4) : { amp: 0, blur: 0 }, fixed = isS && taut === 3;
            const col = isS && !fixed ? C.red : hot || fixed ? C.yellow : C.steel;
            return (
              <g key={i} opacity={t >= R && !isS && t < c.run[0] ? 0.4 : 1}>
                <Spoke x1={x1} y1={y1} x2={x2} y2={y2} amp={v.amp + rv.amp + (isS ? bow : 0)} blur={v.blur + rv.blur} color={col} w={(hot || isS ? 11 : 7) * u} />
                <rect x={-11 * u} y={-26 * u} width={22 * u} height={52 * u} fill={col} transform={`translate(${x2} ${y2}) rotate(${(a * 180) / Math.PI + 90 + (isS ? taut * 90 : 0)})`} />
              </g>
            );
          })}
          <circle cx={hx} cy={hy} r={r1 * 0.98} fill={C.steel} />
        </g>
      </svg>

      {/* numbers sit under the type, large enough to answer in a comment */}
      {t > 1.5 && t < R && (
        <div style={{ position: "absolute", left: tall ? safe.x : hx - 500 * u, width: tall ? safe.w : 1000 * u, bottom: H - safe.b, display: "flex", justifyContent: "space-between" }}>
          {Array.from({ length: n }, (_, i) => {
            const hot = [c.pass1[i], c.pass2[i]].some((p: number) => t >= p && t - p < 0.32);
            return <T key={i} name={`n${i + 1}`} qa={qa && t > 1.9} style={{ width: 88 * u, height: 88 * u, display: "grid", placeItems: "center", background: hot ? C.yellow : C.paper, color: C.ink, fontFamily: TEXT, fontWeight: 800, fontSize: 56 * u, opacity: ramp(t, 1.5 + i * 0.03, 0.2) }}>{i + 1}</T>;
          })}
        </div>
      )}

      <div style={{ position: "absolute", left: safe.x, top: safe.y + 64 * u }}>
        {t < 6.5 && <><Head name="q1" qa={qa} at={0.1} to={6.2} size={(tall ? 112 : 100) * u} color={C.paper}>One spoke</Head><Head name="q2" qa={qa} at={0.32} to={6.25} size={(tall ? 112 : 100) * u} color={C.paper}>is slack.</Head><Head name="q3" qa={qa} at={0.9} to={6.3} size={(tall ? 112 : 100) * u} color={C.yellow}>Listen.</Head></>}
        {t >= 6.4 && t < 10 && <Head name="q4" qa={qa} at={6.45} to={9.7} size={(tall ? 112 : 100) * u} color={C.paper}>Once more.</Head>}
        {t >= 9.8 && t < R + 0.3 && <><Head name="q5" qa={qa} at={9.85} to={R - 0.1} size={(tall ? 112 : 100) * u} color={C.paper}>Which one?</Head>{(c.count as number[]).map((x, i) => t >= x && t < x + 0.68 && <Head key={i} name={`c${3 - i}`} qa={qa} at={x} size={(tall ? 225 : 300) * u} color={C.yellow}>{3 - i}</Head>)}</>}
        {t >= R && t < c.turns[2] + 0.2 && <Head name="a1" qa={qa} at={R + 0.02} to={c.turns[2]} size={(tall ? 170 : 150) * u} color={C.red}>No. {slack + 1}</Head>}
        {t >= c.turns[0] && t < c.turns[2] + 0.2 && <T name="a2" qa={qa && t > c.turns[0] + 0.3 && t < c.turns[2]} style={{ fontFamily: TEXT, fontWeight: 800, fontSize: 52 * u, color: C.paper, opacity: 1 - ramp(t, c.turns[2], 0.15) }}>quarter turn × {taut}</T>}
        {t >= c.turns[2] + 0.2 && <Head name="a3" qa={qa} at={c.turns[2] + 0.25} size={(tall ? 150 : 140) * u} color={C.yellow}>In tune.</Head>}
      </div>
      <Label qa={qa} />
      <EndCard at={c.end} qa={qa} line="Wheels trued by ear and by gauge." />
    </AbsoluteFill>
  );
};
