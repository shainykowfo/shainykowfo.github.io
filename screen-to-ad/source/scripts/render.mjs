// node scripts/render.mjs [filter] [sec,sec,...]  — recordings first, then the ad. With seconds: stills to out/.
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path"; import os from "node:os";
os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
const ROOT = path.resolve(import.meta.dirname, ".."), [, , filter = "", secs] = process.argv, chromiumOptions = { gl: "angle" };
let serveUrl; const fresh = async () => (serveUrl = await bundle({ entryPoint: path.join(ROOT, "src/index.tsx"), publicDir: path.join(ROOT, "public") }));
await fresh();
for (const id of ["rec-phone", "rec-desk", "ad-9x16", "ad-16x9"].filter((i) => i.includes(filter))) {
  if (id === "ad-9x16" && !filter) await fresh();
  const composition = await selectComposition({ serveUrl, id, chromiumOptions, logLevel: "error" }), o = { composition, serveUrl, chromiumOptions, logLevel: "error" };
  if (secs) { for (const s of secs.split(",")) await renderStill({ ...o, frame: Math.min(composition.durationInFrames - 1, Math.round(s * 30)), scale: id.startsWith("rec") ? 0.5 : 0.35, output: path.join(ROOT, `out/${id}-${s}.png`) }); continue; }
  const rec = id.startsWith("rec");
  await renderMedia({ ...o, codec: "h264", crf: rec ? 12 : 19, pixelFormat: "yuv420p", colorSpace: "bt709", ...(rec ? { muted: true } : { audioCodec: "aac", audioBitrate: "192k" }), concurrency: 2, x264Preset: "medium", outputLocation: path.join(ROOT, rec ? `public/rec/${id.slice(4)}.mp4` : `docs/video/${id}.mp4`) });
  console.log(id);
}
