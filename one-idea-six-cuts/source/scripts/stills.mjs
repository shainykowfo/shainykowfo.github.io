// node scripts/stills.mjs <id filter> <sec,sec,...>  — quick look at chosen moments
import { serve, jobs, selectComposition, renderStill, chromiumOptions, path, ROOT } from "./lib.mjs";
const [, , filter, secs] = process.argv, serveUrl = await serve();
for (const j of jobs(filter)) {
  const composition = await selectComposition({ serveUrl, id: j.id, chromiumOptions });
  for (const s of secs.split(",")) await renderStill({ composition, serveUrl, chromiumOptions, frame: Math.min(composition.durationInFrames - 1, Math.round(s * 30)), scale: 0.3, output: path.join(ROOT, `out/still/${j.id}-${s}.png`) });
}
