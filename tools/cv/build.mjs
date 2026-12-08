/* Builds the CV PDF from tools/cv/content.mjs.

   node tools/cv/build.mjs                   → cv/Werner-van-Huffelen-CV-Source.pdf
   node tools/cv/build.mjs --out cv/X.pdf    → somewhere else
   node tools/cv/build.mjs --html            → also keeps the print HTML

   PLAYWRIGHT=<path to playwright>  where Playwright lives outside the project.  */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cv from './content.mjs';

const pw = await import(process.env.PLAYWRIGHT ?? 'playwright');
const chromium = pw.chromium ?? pw.default?.chromium;

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const argOut = process.argv.indexOf('--out');
const OUT = path.resolve(ROOT, argOut > -1 ? process.argv[argOut + 1] : 'cv/Werner-van-Huffelen-CV-Source.pdf');

/* ---------------------------------------------------------------- helpers */
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const up = (s) => esc(s);
const ARR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9"/></svg>';

const section = (label, inner) => `<section class="sec"><h2 class="mono">${up(label)}</h2>${inner}</section>`;
const rows = (list) => `<dl class="rows">${list.map((r) => `<div><dt>${up(r.k)}</dt><dd>${
  r.href ? `<a href="${esc(r.href)}">${esc(r.v)}</a>` : esc(r.v)}</dd></div>`).join('')}</dl>`;
const bullets = (list, one) => `<ul class="list${one ? ' one' : ''}">${list.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>`;

const job = (j, i) => `
<article class="job${i === 0 ? ' now' : ''}">
  <i class="mark"></i>
  <div class="top"><h3>${esc(j.role)}</h3><span class="mono">${up(j.when)}</span></div>
  <div class="org"><b>${esc(j.org)}</b><span class="mono">${up(j.tag)}</span></div>
  ${j.sub ? `<p class="sub">${esc(j.sub)}</p>` : ''}
  <ul>${j.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>
</article>`;

/* ------------------------------------------------------------- the pages */
const ruler = `
<div class="ruler">
  ${cv.meta.ticks.map((t, i) => {
    const f = i / (cv.meta.ticks.length - 1);
    const x = `calc(var(--m) + (100% - 2 * var(--m)) * ${f})`;   // inside the margins; the line itself bleeds
    const last = i === cv.meta.ticks.length - 1;
    return `${last ? `<i class="dot" style="left:${x}"></i>` : `<i style="left:${x}"></i>`}
            <span class="s${i}" style="left:${x}">${up(t)}</span>`;
  }).join('')}
</div>`;

const page1 = `
<section class="page">
  <header class="head">
    <div class="grid-bg"></div>
    <p class="mono">${up(cv.meta.kicker)}</p>
    <h1 class="disp name">${esc(cv.meta.first)}<br><b>${esc(cv.meta.last)}</b></h1>
    <p class="mono">${up(cv.meta.role)}</p>
    <i class="halo"></i>
    <figure class="who"><img src="/assets/t/mono/portrait-moon.webp" alt="Portrait of Werner van Huffelen"></figure>
  </header>
  ${ruler}
  <div class="body">
    <div class="side">
      ${section('Personal details', rows(cv.details))}
      ${section('Selected work', rows(cv.work))}
      ${section('Skills', bullets(cv.skills))}
      ${section('Tools', bullets(cv.tools))}
    </div>
    <div class="main">
      ${section('About me', `<div class="about">${cv.about.map((p) => `<p>${esc(p)}</p>`).join('')}</div>`)}
      ${section('Relevant experience', cv.experience.slice(0, 1).map(job).join(''))}
    </div>
  </div>
</section>`;

const page2 = `
<section class="page">
  <div class="body">
    <div class="side">
      ${section('Education', `<ul class="edu">${cv.education.map((e) => `<li><b>${esc(e.k)}</b><span>${esc(e.v)}</span><em>${esc(e.y)}</em></li>`).join('')}</ul>`)}
      ${section('Languages', bullets(cv.languages, true))}
      ${section('Outside of design', `<p style="font-size:8.4pt">${esc(cv.outside)}</p>`)}
    </div>
    <div class="main">
      ${section('Relevant experience, continued', cv.experience.slice(1).map((j, i) => job(j, i + 1)).join(''))}
    </div>
  </div>
  <div class="cta">
    <p class="mono">Contact</p>
    <p class="lead">${esc(cv.contact.lead)}<br>${esc(cv.contact.lead2)} <b>${esc(cv.contact.bold)}</b></p>
    <div class="pills">
      <a class="pill" href="mailto:hello@wernervanhuffelen.com">hello@wernervanhuffelen.com<span class="arr">${ARR}</span></a>
      <a class="pill ghost" href="https://www.wernervanhuffelen.com/">wernervanhuffelen.com</a>
    </div>
  </div>
  <div class="foot"><span class="mono">© 2026 Werner van Huffelen</span><span class="mono">Berlin</span></div>
  <p class="mark-big">Werner van Huffelen<i class="stop"></i></p>
</section>`;

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<title>${esc(cv.meta.title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@300..700&display=swap">
<link rel="stylesheet" href="/__cv.css">
</head><body>${page1}${page2}</body></html>`;

/* ---------------------------------------------------------------- serve it */
const MIME = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.webp':'image/webp',
  '.jpg':'image/jpeg', '.png':'image/png', '.svg':'image/svg+xml', '.woff2':'font/woff2' };

const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url === '/__cv') { res.writeHead(200, { 'content-type': MIME['.html'] }); return res.end(html); }
  if (url === '/__cv.css') { res.writeHead(200, { 'content-type': MIME['.css'] }); return res.end(fs.readFileSync(path.join(HERE, 'cv.css'))); }
  const f = path.join(ROOT, url);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('404'); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(4174, r));

if (process.argv.includes('--html')) fs.writeFileSync(path.join(HERE, 'preview.html'), html);

const browser = await chromium.launch();
const tab = await browser.newPage();
await tab.goto('http://127.0.0.1:4174/__cv', { waitUntil: 'networkidle' });
await tab.evaluate(() => document.fonts.ready);
await tab.emulateMedia({ media: 'print' });

/* a column that overruns its page prints over the edge, so say so */
const spills = await tab.evaluate(() => {
  const out = [];
  document.querySelectorAll('.page').forEach((pg, i) => {
    const limit = pg.getBoundingClientRect().bottom - parseFloat(getComputedStyle(pg).paddingBottom);
    for (const ch of pg.querySelectorAll('*')) {
      if (ch.children.length || ch.closest('.mark-big') || ch.closest('.head')) continue;
      const over = Math.round(ch.getBoundingClientRect().bottom - limit);
      if (over > 1) out.push(`page ${i + 1}: "${(ch.textContent || ch.tagName).trim().slice(0, 44)}" overruns by ${over}px`);
    }
  });
  return out;
});
if (spills.length) console.warn('!  ' + spills.slice(0, 6).join('\n!  '));

fs.mkdirSync(path.dirname(OUT), { recursive: true });
await tab.pdf({ path: OUT, width: '210mm', height: '297mm', printBackground: true, preferCSSPageSize: true });
await browser.close();
server.close();
console.log(`${OUT}  ·  ${(fs.statSync(OUT).size / 1048576).toFixed(2)} MB`);
