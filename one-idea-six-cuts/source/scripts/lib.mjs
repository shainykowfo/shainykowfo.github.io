import { bundle } from "@remotion/bundler";
import { selectComposition, renderStill, renderMedia } from "@remotion/renderer";
import { readFileSync } from "node:fs";
import path from "node:path";
import os from "node:os";
export const ROOT = path.resolve(import.meta.dirname, "..");
export const json = (p) => JSON.parse(readFileSync(path.join(ROOT, p), "utf8"));
export const calendar = json("calendar.json"), brand = json("brand/quarter-turn.json");
try { os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL); } catch {}
export const serve = () => bundle({ entryPoint: path.join(ROOT, "src/index.ts"), publicDir: path.join(ROOT, "public") });
export const chromiumOptions = { gl: "angle" };
export const jobs = (filter) => calendar.pieces.flatMap((p) => calendar.formats.map((f) => ({ piece: p, format: f, id: `${p.id}-${f}` }))).filter((j) => !filter || j.id.includes(filter));
export { selectComposition, renderStill, renderMedia, path };
