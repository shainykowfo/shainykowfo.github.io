// node scripts/check.mjs — the pass every file goes through before a person looks at it
import { renderFrames } from "@remotion/renderer";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync, existsSync } from "node:fs";
import os from "node:os";
import { serve, jobs, selectComposition, chromiumOptions, path, ROOT, json, brand, calendar } from "./lib.mjs";

const run = (c, a) => { const r = spawnSync(c, a, { encoding: "utf8", maxBuffer: 1e8 }); return r.stdout + r.stderr; };
const lum = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [x, y] = [lum(brand.colors[a]), lum(brand.colors[b])].sort((p, q) => q - p); return +((x + 0.05) / (y + 0.05)).toFixed(1); };
const SIZE = { "9x16": [1080, 1920], "16x9": [1920, 1080] }, MIN_TEXT = 30, serveUrl = await serve(), report = [];

for (const j of jobs(process.argv[2])) {
  const checks = [], add = (name, pass, detail) => checks.push({ name, pass, detail });
  const file = path.join(ROOT, `docs/video/${j.id}.mp4`), data = json(`data/${j.piece.id}.json`), [W, H] = SIZE[j.format], safe = brand.safe[j.format];

  if (!existsSync(file)) { add("file", false, "missing"); report.push({ id: j.id, checks }); continue; }
  const p = JSON.parse(run("ffprobe", ["-v", "quiet", "-print_format", "json", "-show_streams", "-show_format", file])), v = p.streams.find((s) => s.codec_type === "video"), a = p.streams.find((s) => s.codec_type === "audio");
  add("file", v.width === W && v.height === H && v.codec_name === "h264" && v.pix_fmt === "yuv420p" && !!a, `${v.width}x${v.height}, ${v.codec_name}, ${eval(v.r_frame_rate)} fps, ${(+p.format.duration).toFixed(1)} s, ${(p.format.size / 1e6).toFixed(1)} MB`);

  const e = run("ffmpeg", ["-hide_banner", "-i", file, "-af", "ebur128=peak=true", "-f", "null", "-"]), tail = e.slice(e.lastIndexOf("Summary:"));
  const I = +/I:\s+(-?[\d.]+) LUFS/.exec(tail)[1], TP = +/Peak:\s+(-?[\d.]+) dBFS/.exec(tail)[1], L = brand.loudness;
  add("loudness", Math.abs(I - L.integrated) <= L.tolerance && TP <= L.truePeakMax, `${I} LUFS, true peak ${TP} dB (target ${L.integrated} ±${L.tolerance}, max ${L.truePeakMax})`);

  // Measure every text box in the real layout, twice a second.
  const boxes = [], tmp = mkdtempSync(path.join(os.tmpdir(), "qa-")), inputProps = { id: j.piece.id, qa: true };
  const composition = await selectComposition({ serveUrl, id: j.id, inputProps, chromiumOptions });
  await renderFrames({ composition, serveUrl, inputProps, chromiumOptions, everyNthFrame: 5, concurrency: 2, imageFormat: "jpeg", jpegQuality: 10, outputDir: tmp, muted: true, onStart: () => {}, onFrameUpdate: () => {}, onBrowserLog: (l) => { if (l.text.startsWith("QA ")) boxes.push(JSON.parse(l.text.slice(3))); } });
  rmSync(tmp, { recursive: true, force: true });
  const box = { x: W * safe.left - 1, y: H * safe.top - 1, r: W * (1 - safe.right) + 1, b: H * (1 - safe.bottom) + 1 };
  const outside = boxes.filter((q) => q.x < box.x || q.y < box.y || q.r > box.r || q.b > box.b);
  add("safe area", boxes.length > 0 && !outside.length, outside.length ? [...new Set(outside.map((q) => `${q.name} at ${(q.frame / 30).toFixed(1)}s: ${Math.round(q.x)},${Math.round(q.y)} to ${Math.round(q.r)},${Math.round(q.b)}`))].slice(0, 6).join("; ") : `${boxes.length} text boxes measured, all inside (${safe.why})`);
  const small = Math.min(...boxes.map((q) => q.size)); add("text size", small >= MIN_TEXT, `smallest text ${Math.round(small)} px, minimum ${MIN_TEXT}`);
  const fonts = [...new Set(boxes.map((q) => q.font.split(",")[0].replace(/["']/g, "")))]; add("brand fonts", fonts.every((f) => Object.values(brand.fonts).includes(f)), fonts.join(", "));
  const upto = Math.floor((data.cues.end ?? 1e9) * 30), frames = [...new Set(boxes.filter((q) => q.frame < upto).map((q) => q.frame))], labelled = new Set(boxes.filter((q) => q.name === "label").map((q) => q.frame));
  add("AI label", frames.length > 0 && frames.every((f) => labelled.has(f)), `on screen in ${frames.filter((f) => labelled.has(f)).length} of ${frames.length} sampled frames before the end card`);

  if (data.lines.length) {
    const cps = Math.max(...data.lines.map((l) => l.text.length / (l.end - l.start))), heard = Math.min(...data.lines.map((l) => l.aligned)), cap = new Set(boxes.filter((q) => q.name === "caption").map((q) => q.frame));
    const spoken = [...new Set(boxes.map((q) => q.frame))].filter((f) => f < upto && data.lines.some((l) => f / 30 > l.start + 0.05 && f / 30 < l.end - 0.1));
    add("captions", spoken.every((f) => cap.has(f)) && heard >= 0.6 && cps <= 22, `shown in ${spoken.filter((f) => cap.has(f)).length} of ${spoken.length} sampled spoken frames, ${Math.round(heard * 100)}% word match on the worst line, ${cps.toFixed(0)} characters/s at most`);
  } else add("captions", true, "no speech; the question and answer are on screen");
  add("facts", j.piece.facts.every((f) => f.source), `${j.piece.facts.length === 1 ? "1 claim, with" : `${j.piece.facts.length} claims, each with`} a source`);
  report.push({ id: j.id, title: j.piece.title, format: j.format, pass: checks.every((c) => c.pass), checks });
  console.log(checks.every((c) => c.pass) ? "PASS" : "FAIL", j.id); checks.forEach((c) => console.log("  ", c.pass ? "ok  " : "FAIL", c.name, "—", c.detail));
}
const pairs = [["paper", "ink"], ["ink", "yellow"], ["yellow", "ink"], ["ink", "paper"], ["red", "ink"], ["paper", "red"]].map(([a, b]) => ({ text: a, on: b, ratio: contrast(a, b), pass: contrast(a, b) >= 3 }));
console.log("contrast", pairs.map((p) => `${p.text}/${p.on} ${p.ratio}`).join(", "));
if (!process.argv[2]) writeFileSync(path.join(ROOT, "docs/qa.json"), JSON.stringify({ week: calendar.week, brand: brand.name, contrast: pairs, pieces: report }, null, 1));
process.exit(report.every((r) => r.pass) && pairs.every((p) => p.pass) ? 0 : 1);
