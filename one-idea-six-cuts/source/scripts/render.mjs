// node scripts/render.mjs [id filter]  — every piece in every format, plus a poster frame
import { serve, jobs, selectComposition, renderMedia, renderStill, chromiumOptions, path, ROOT, json } from "./lib.mjs";
const serveUrl = await serve();
for (const j of jobs(process.argv[2])) {
  const t0 = Date.now(), composition = await selectComposition({ serveUrl, id: j.id, chromiumOptions });
  await renderMedia({ composition, serveUrl, chromiumOptions, codec: "h264", crf: 19, pixelFormat: "yuv420p", colorSpace: "bt709", audioCodec: "aac", audioBitrate: "192k", concurrency: 2, x264Preset: "medium", outputLocation: path.join(ROOT, `docs/video/${j.id}.mp4`) });
  const cues = json(`data/${j.piece.id}.json`).cues;
  await renderStill({ composition, serveUrl, chromiumOptions, frame: Math.round((j.piece.id.startsWith("p1") ? 2.95 : j.piece.id.startsWith("p2") ? cues.reveal + 0.35 : 6.6) * 30), imageFormat: "jpeg", jpegQuality: 86, scale: 0.6, output: path.join(ROOT, `docs/video/${j.id}.jpg`) });
  console.log(j.id, ((Date.now() - t0) / 1000).toFixed(0) + "s");
}
