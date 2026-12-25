// node scripts/page.mjs — builds docs/index.html from the calendar, the QA report and the asset log
import { readFileSync, writeFileSync } from "node:fs";
import { ROOT, json, brand, calendar, path } from "./lib.mjs";
const qa = json("docs/qa.json"), esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const rows = readFileSync(path.join(ROOT, "assets.csv"), "utf8").trim().split(/\r?\n/).map((l) => [...l.matchAll(/("([^"]*)"|[^,]*)(,|$)/g)].map((m) => m[2] ?? m[1]).slice(0, 6));
const NOTE = {
  explainer: "Myth, cause, fix, proof. The drawing turns edge-on so a wobble becomes something you can measure.",
  quiz: "Sound first. Eight plucks, one is wrong, and nothing on screen gives it away before the answer. Turn the sound on.",
  offer: "Four beats and a sign-off: day, drop-off, pick-up, price. The wheel is a three.js model built in code.",
};
const vid = (id, f) => `<video controls playsinline preload="none" poster="video/${id}-${f}.jpg" class="${f === "9x16" ? "tall" : "wide"}" src="video/${id}-${f}.mp4"></video>`;
const piece = (p) => `<section id="${p.id}"><header><h2>${esc(p.title)}</h2><p>${NOTE[p.template]}</p><p class="made">${esc(p.made[0].toUpperCase() + p.made.slice(1))}. Nothing filmed.</p></header><div class="pair">${vid(p.id, "9x16")}${vid(p.id, "16x9")}</div>
<details><summary>Sources for the claims (${p.facts.length})</summary><ul>${p.facts.map((f) => `<li>${esc(f.claim)}. ${/^http/.test(f.source) ? `<a href="${f.source}">${new URL(f.source).hostname.replace("www.", "")}</a>` : esc(f.source[0].toUpperCase() + f.source.slice(1)) + "."}</li>`).join("")}</ul></details></section>`;
const names = qa.pieces[0].checks.map((c) => c.name);
const passed = qa.pieces.filter((p) => p.pass).length;
writeFileSync(path.join(ROOT, "docs/index.html"), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>One idea, six cuts</title><link rel="icon" href="../home/icon.svg">
<meta name="description" content="A small content pipeline: one idea, three short videos, two formats each, made in code and checked by tests."><meta property="og:image" content="https://shainykowfo.github.io/one-idea-six-cuts/video/p1-not-bent-16x9.jpg">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;600;800&family=Unbounded:wght@900&display=swap" rel="stylesheet">
<style>
:root{--y:${brand.colors.yellow};--i:${brand.colors.ink};--p:${brand.colors.paper};--r:${brand.colors.red}}
*{box-sizing:border-box;margin:0}body{background:var(--p);color:var(--i);font:400 18px/1.5 Archivo,Arial,sans-serif}
a{color:inherit;text-underline-offset:3px}main,.top>div{max-width:1180px;margin:auto;padding:0 24px}
.top{background:var(--y);padding:72px 0 64px}h1,h2{font-family:Unbounded,Arial Black,sans-serif;font-weight:900;letter-spacing:-.035em;line-height:1.05}
h1{font-size:clamp(40px,7.4vw,92px)}.top p{max-width:62ch;margin-top:22px}.top p+p{margin-top:12px}
section{padding:72px 0 0}section header{display:grid;gap:8px;max-width:62ch;margin-bottom:26px}h2{font-size:clamp(26px,3.6vw,42px)}.made{font-weight:600}
.pair{display:grid;grid-template-columns:minmax(0,9fr) minmax(0,25.3fr);gap:16px;align-items:end}video{display:block;width:100%;background:var(--i)}.tall{aspect-ratio:9/16}.wide{aspect-ratio:16/9}
details{margin-top:16px}summary{cursor:pointer;font-weight:600}ul{padding-left:20px;margin-top:8px}
.scroll{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:15px;margin-top:20px}th,td{text-align:left;padding:10px 14px 10px 0;border-bottom:1px solid #16181d2e;vertical-align:top;font-variant-numeric:tabular-nums}th{font-weight:800;white-space:nowrap}td:first-child{font-weight:600;white-space:nowrap}.no{color:var(--r);font-weight:800}
ol{padding-left:22px;margin-top:18px;max-width:70ch}ol li{margin-bottom:10px}code{font-size:.9em;background:#16181d12;padding:1px 5px}footer{padding:72px 0 80px;max-width:62ch}
@media(max-width:720px){.pair{grid-template-columns:1fr}.tall{max-width:300px}.top{padding:48px 0 40px}section{padding-top:56px}}
</style></head><body><div class="top"><div><h1>One idea,<br>six cuts.</h1>
<p>One master idea, "a bicycle wheel is a tuned instrument", turned into three short videos in two formats each. One brand file, one calendar, three code templates.</p>
<p>${esc(brand.name)} is a fictional wheel shop. The narration is an AI voice. Claude Code, an AI agent, did the hands-on work: storyboard, code, sound, renders and checks.</p></div></div>
<main>${calendar.pieces.map(piece).join("")}
<section><header><h2>Checked before review</h2><p>${passed} of ${qa.pieces.length} files pass every check. The safe-area test measures each text box in the rendered layout, six times a second.</p></header>
<div class="scroll"><table><tr><th>Video</th>${names.map((n) => `<th>${n[0].toUpperCase() + n.slice(1)}</th>`).join("")}</tr>${qa.pieces.map((p) => `<tr><td>${p.id}</td>${p.checks.map((c) => `<td>${c.pass ? "" : '<span class="no">Fail. </span>'}${esc(c.detail)}</td>`).join("")}</tr>`).join("")}</table></div></section>
<section><header><h2>How a new piece is made</h2></header><ol><li>Add a row to <code>calendar.json</code>: template, script, facts with sources.</li><li><code>npm run audio</code> speaks the script, times every word, builds the sound and masters it to −14 LUFS.</li><li><code>npm run render</code> makes both formats from the same template. Animation follows the spoken words.</li><li><code>npm run check</code> tests the finished files. A person looks only after that.</li></ol></section>
<section><header><h2>Asset log</h2></header><div class="scroll"><table><tr>${rows[0].map((h) => `<th>${h[0].toUpperCase() + h.slice(1)}</th>`).join("")}</tr>${rows.slice(1).map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</table></div></section>
<footer><p>Source: <a href="https://github.com/shainykowfo/shainykowfo.github.io/tree/main/one-idea-six-cuts">github.com/shainykowfo/shainykowfo.github.io</a></p></footer></main></body></html>`);
