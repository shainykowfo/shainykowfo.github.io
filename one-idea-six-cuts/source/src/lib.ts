import { loadFont as display } from "@remotion/google-fonts/Unbounded";
import { loadFont as text } from "@remotion/google-fonts/Archivo";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import brand from "../brand/quarter-turn.json";
import p1 from "../data/p1-not-bent.json";
import p2 from "../data/p2-which-one.json";
import p3 from "../data/p3-truing-day.json";

export type Format = "9x16" | "16x9";
export type Word = { w: string; s: number; e: number };
export type Line = { id: string; text: string; start: number; end: number; words: Word[] };
export type PieceData = { durationInFrames: number; lines: Line[]; cues: Record<string, any> };

export const SIZES: Record<Format, [number, number]> = { "9x16": [1080, 1920], "16x9": [1920, 1080] };
export const DATA: Record<string, PieceData> = { "p1-not-bent": p1 as any, "p2-which-one": p2 as any, "p3-truing-day": p3 as any };
export const BRAND = brand;
export const C = brand.colors;
export const DISPLAY = display("normal", { weights: ["700", "900"], subsets: ["latin"] }).fontFamily;
export const TEXT = text("normal", { weights: ["600", "800"], subsets: ["latin"] }).fontFamily;

export const out = Easing.bezier(0.16, 1, 0.3, 1);
export const inOut = Easing.bezier(0.7, 0, 0.2, 1);

/** Time in seconds, the frame's format and its safe box in pixels. */
export const useStage = () => {
  const { width: W, height: H, fps } = useVideoConfig();
  const t = useCurrentFrame() / fps;
  const tall = H > W;
  const s = BRAND.safe[tall ? "9x16" : "16x9"];
  const safe = { x: W * s.left, y: H * s.top, r: W * (1 - s.right), b: H * (1 - s.bottom), w: W * (1 - s.left - s.right), h: H * (1 - s.top - s.bottom) };
  return { t, W, H, tall, safe, u: Math.min(W, H) / 1080 };
};

/** Eased 0..1 progress from second a, lasting d seconds. */
export const ramp = (t: number, a: number, d: number, e = out) => interpolate(t, [a, a + d], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: e });
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const line = (d: PieceData, id: string) => d.lines.find((l) => l.id === id)!;
