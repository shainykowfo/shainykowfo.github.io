import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const root = dirname(fileURLToPath(import.meta.url));
const fail = (msg) => { console.error("build error: " + msg); process.exit(1); };
const esc = (v) => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const md = (v) => String(v).replace(/\r?\n/g, " ").replace(/\|/g, "\\|");
const need = (obj, key, label) => {
  if (typeof obj[key] !== "string" || !obj[key].trim()) fail(`${label}: missing "${key}"`);
  return obj[key];
};
let data;
try { data = JSON.parse(readFileSync(join(root, "projects.json"), "utf8")); }
catch (e) { fail("cannot read projects.json: " + e.message); }
if (!data || !Array.isArray(data.works) || !Array.isArray(data.apps)) fail('projects.json must have "works" and "apps" arrays');
const site = need(data, "site", "projects.json");
const repo = need(data, "repo", "projects.json");
const works = data.works.map((w, i) => {
  const slug = need(w, "slug", `work #${i + 1}`);
  const name = need(w, "name", `work "${slug}"`);
  const kind = need(w, "kind", `work "${slug}"`);
  const made = need(w, "made", `work "${slug}"`);
  const line = need(w, "line", `work "${slug}"`);
  const alt = need(w, "alt", `work "${slug}"`);
  if (w.size !== "wide" && w.size !== "half") fail(`work "${slug}": "size" must be "wide" or "half"`);
  if (!existsSync(join(root, slug, "index.html"))) fail(`work "${slug}": missing ${slug}/index.html`);
  if (!existsSync(join(root, "home", slug + ".jpg"))) fail(`work "${slug}": missing home/${slug}.jpg`);
  const mp4 = existsSync(join(root, "home", slug + ".mp4"));
  const code = w.code ? need(w, "code", `work "${slug}"`) : slug;
  return { slug, name, kind, made, line, alt, size: w.size, ratio: w.ratio, mp4, code };
});
const apps = data.apps.map((a, i) => {
  const r = need(a, "repo", `app #${i + 1}`);
  const name = need(a, "name", `app "${r}"`);
  const line = need(a, "line", `app "${r}"`);
  if (!existsSync(join(root, "home", r + ".webp"))) fail(`app "${r}": missing home/${r}.webp`);
  return { repo: r, name, line };
});
const title = "ekertvlad: websites, videos and desktop apps";
const desc = "Concept websites and videos with fictional brands, plus free open-source desktop apps for Windows and macOS.";
const ogImage = site + "home/share.jpg";
const workHtml = works.map((w) => {
  const href = `${w.slug}/`;
  const codeHref = `${repo}/tree/main/${w.code}`;
  const media = w.mp4
    ? `<video muted loop playsinline preload="none" poster="home/${esc(w.slug)}.jpg" src="home/${esc(w.slug)}.mp4" data-autoplay aria-hidden="true"></video>`
    : `<img src="home/${esc(w.slug)}.jpg" alt="${esc(w.alt)}" loading="lazy">`;
  return `      <article class="work ${esc(w.size)}"${w.ratio ? ` style="--ratio: ${esc(w.ratio)}"` : ""}>
        <a class="media" href="${esc(href)}" aria-label="${esc(w.name)}">${media}</a>
        <div class="work-meta">
          <div><h3 class="work-title"><a href="${esc(href)}">${esc(w.name)}</a></h3>
            <p class="work-line">${esc(w.line)}</p></div>
          <div class="work-info"><p>${esc(w.kind)}</p><p>${esc(w.made)}</p>
            <p class="work-links"><a href="${esc(href)}">Open</a><a href="${esc(codeHref)}">Code</a></p></div>
        </div>
      </article>`;
}).join("\n");

const appsHtml = apps.map((a) => {
  const href = `https://github.com/shainykowfo/${a.repo}`;
  return `      <a class="app" href="${esc(href)}">
        <span class="app-media"><img src="home/${esc(a.repo)}.webp" alt="${esc(a.name)}" loading="lazy"></span>
        <span class="app-name">${esc(a.name)}</span>
        <span class="app-line">${esc(a.line)}</span>
      </a>`;
}).join("\n");

const script = `<script>
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var videos = Array.prototype.slice.call(document.querySelectorAll("video[data-autoplay]"));
  if (!videos.length || !("IntersectionObserver" in window)) return;
  function sync() {
    videos.forEach(function (v) {
      if (reduce.matches || !v.dataset.visible) return v.pause();
      v.muted = true; var p = v.play(); if (p && p.catch) p.catch(function () {});
    });
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { e.target.dataset.visible = e.isIntersecting && e.intersectionRatio >= 0.4 ? "1" : ""; });
    sync();
  }, { threshold: 0.4 });
  videos.forEach(function (v) { io.observe(v); });
  if (reduce.addEventListener) reduce.addEventListener("change", sync); else if (reduce.addListener) reduce.addListener(sync);
})();
</script>`;

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <link rel="canonical" href="${esc(site)}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:image" content="${esc(ogImage)}">
  <meta property="og:url" content="${esc(site)}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="home/icon.svg" type="image/svg+xml">
  <link rel="preload" href="home/geist-latin-500-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="home/style.css">
</head>
<body>
  <header class="site-header">
    <a class="brand" href="/">ekertvlad</a>
    <nav class="nav" aria-label="Main"><a href="#work">Work</a><a href="#apps">Apps</a><a href="https://github.com/shainykowfo">GitHub</a></nav>
  </header>
  <main>
    <div class="hero">
      <h1>Websites and videos you can open.</h1>
      <p>Concept projects with fictional brands. Every one is live, and the code is here.</p>
    </div>
    <section id="work" aria-label="Work">
      <div class="work-grid">
${workHtml}
      </div>
    </section>
    <section id="apps" aria-labelledby="apps-title">
      <div class="apps-intro"><h2 id="apps-title">Desktop apps</h2><p>Free and open source, for Windows, most of them for macOS too.</p></div>
      <div class="apps">
${appsHtml}
      </div>
    </section>
  </main>
  <footer class="site-footer"><span>Brands on this page are fictional.</span><a href="${esc(repo)}">Source</a></footer>
  ${script}
</body>
</html>
`;

const readmeWorks = works.map((w) => {
  const live = `${site}${w.slug}/`;
  const folder = `${repo}/tree/main/${w.slug}`;
  return `| <a href="${esc(live)}"><img src="home/${esc(w.slug)}.jpg" alt="${esc(w.alt)}" width="420"></a> | **[${esc(md(w.name))}](${esc(live)})**<br>${esc(md(w.line))}<br>${esc(md(w.made))}<br>[${esc(md(w.slug))}/](${esc(folder)}) |`;
}).join("\n");

const readme = `# Websites and videos

**[Open the site](${site})**

| | |
| --- | --- |
${readmeWorks}

## Add a project

1. Create a folder \`<slug>/\` with an \`index.html\`.
2. Add \`home/<slug>.jpg\` (1280 px wide), and optionally \`home/<slug>.mp4\` without sound, up to 1 MB.
3. Add a record to \`projects.json\`.
4. Run \`node build.mjs\`.

Brands are fictional.
`;

writeFileSync(join(root, "index.html"), html);
writeFileSync(join(root, "README.md"), readme);
console.log("Wrote index.html and README.md");
