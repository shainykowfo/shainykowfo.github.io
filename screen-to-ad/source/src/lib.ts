import { loadFont as display } from "@remotion/google-fonts/BricolageGrotesque";
import { loadFont as ui } from "@remotion/google-fonts/Figtree";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import ad from "../data/ad.json";

export type Word = { w: string; s: number; e: number };
export type Line = { id: string; text: string; start: number; end: number; words: Word[] };
export const AD = ad as { durationInFrames: number; lines: Line[]; cues: Record<string, number> };
export const Q = AD.cues;
export const C = { ink: "#0D2240", sky: "#BFD9EE", pale: "#E8F1F8", white: "#FFFFFF", coral: "#FF5533", sun: "#FFC24A", mute: "#5C6F88", line: "#DCE5EE" };
export const DISPLAY = display("normal", { weights: ["800"], subsets: ["latin"] }).fontFamily;
export const UI = ui("normal", { weights: ["500", "600", "700", "800"], subsets: ["latin"] }).fontFamily;
export const out = Easing.bezier(0.16, 1, 0.3, 1);
export const inOut = Easing.bezier(0.65, 0, 0.2, 1);
export const ramp = (t: number, a: number, d: number, e = out) => interpolate(t, [a, a + d], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: e });
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const useT = () => { const { fps } = useVideoConfig(); return useCurrentFrame() / fps; };
export const useStage = () => {
  const { width: W, height: H } = useVideoConfig(), tall = H > W;
  const s = tall ? { l: 0.07, r: 0.1, t: 0.12, b: 0.2 } : { l: 0.055, r: 0.055, t: 0.07, b: 0.07 };
  return { t: useT(), W, H, tall, u: Math.min(W, H) / 1080, x: W * s.l, y: H * s.t, r: W * (1 - s.r), b: H * (1 - s.b), w: W * (1 - s.l - s.r) };
};
