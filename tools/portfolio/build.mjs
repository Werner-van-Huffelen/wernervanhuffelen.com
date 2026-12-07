/* Builds the shareable PDF portfolio out of the site's own pages, so the deck
   can never drift from what is published.

   node tools/portfolio/build.mjs            → cv/Werner-van-Huffelen-Portfolio.pdf
   node tools/portfolio/build.mjs --html     → also keeps the print HTML, to open in a browser

   PLAYWRIGHT=<path to playwright>  where Playwright lives outside the project.  */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { PAGES, readCase, readHome } from './extract.mjs';

const pw = await import(process.env.PLAYWRIGHT ?? 'playwright');
const chromium = pw.chromium ?? pw.default?.chromium;

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const CACHE = path.join(HERE, '.cache');
const OUT = path.join(ROOT, 'cv', 'Werner-van-Huffelen-Portfolio.pdf');
const YEAR = '2026';

fs.mkdirSync(CACHE, { recursive: true });

/* ------------------------------------------------- images, cut down to size
   The site's assets run to 4348px and are WebP with an alpha channel. At A4
   landscape nothing sits wider than ~190mm, and Chromium re-encodes WebP into
   the PDF losslessly — a 26 MB file. So each one is resized, laid on the flat
   colour it sits on in the layout, and written as a JPEG, which Chromium
   carries into the PDF as it stands.                                        */
const TINT = { mat:'#e8e5ee', lav:'#e2dcff', night:'#15111f', paper:'#f1f0f3' };

function small(src, maxW, bg = TINT.paper) {
  const abs = path.join(ROOT, src.replace(/^\//, ''));
  if (!fs.existsSync(abs)) return '/' + src.replace(/^\//, '');
  const key = crypto.createHash('sha1')
    .update(`${src}:${maxW}:${bg}:${fs.statSync(abs).mtimeMs}`).digest('hex').slice(0, 16);
  const out = path.join(CACHE, key + '.jpg');
  if (!fs.existsSync(out)) execFileSync('convert', [
    abs, '-resize', `${maxW}x${maxW}>`,
    '-background', bg, '-alpha', 'remove', '-alpha', 'off',
    '-sampling-factor', '4:4:4', '-quality', '88', '-strip', out,
  ]);
  return '/__img/' + key + '.jpg';
}

/* ---------------------------------------------------------------- the server */
const MIME = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.js':'text/javascript', '.mjs':'text/javascript', '.webp':'image/webp', '.jpg':'image/jpeg',
  '.jpeg':'image/jpeg', '.png':'image/png', '.svg':'image/svg+xml', '.woff2':'font/woff2',
  '.mp4':'video/mp4', '.json':'application/json', '.xml':'application/xml', '.txt':'text/plain' };

let printHtml = '<!doctype html><title>not built yet</title>';

const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url === '/__print') { res.writeHead(200, { 'content-type': MIME['.html'] }); return res.end(printHtml); }
  if (url === '/__print.css') { res.writeHead(200, { 'content-type': MIME['.css'] }); return res.end(fs.readFileSync(path.join(HERE, 'print.css'))); }

  const file = url.startsWith('/__img/')
    ? path.join(CACHE, path.basename(url))
    : path.join(ROOT, url === '/' ? '/index.html' : url);

  let f = file;
  if (!f.startsWith(ROOT) && !f.startsWith(CACHE)) { res.writeHead(403); return res.end(); }
  if (!fs.existsSync(f) && fs.existsSync(f + '.html')) f += '.html';            // the site's pretty URLs
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('404'); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});

/* ------------------------------------------------------------------ helpers */
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const pad = (n) => String(n).padStart(2, '0');

/* the site sets the closing word bold and ends it on the violet full stop */
function display(text) {
  const t = String(text).replace(/\s+/g, ' ').trim().replace(/\.$/, '');
  const words = t.split(' ');
  const last = words.pop();
  return `${words.length ? esc(words.join(' ')) + ' ' : ''}<b>${esc(last)}<i class="stop"></i></b>`;
}

const shotCap = (s) => s.cap || (s.alt.split(/[:,]/)[0] || '').trim();

const groundOf = (s, tint) => (s.bare ? TINT.paper : tint === 'night' ? TINT.night : TINT.mat);

function figureHtml(s, maxW, tint = '') {
  const cls = ['shot', s.bare ? 'bare' : '', tint].filter(Boolean).join(' ');
  const cap = shotCap(s);
  return `<figure>
    <div class="${cls}"><img src="${small(s.src, maxW, groundOf(s, tint))}" alt="${esc(s.alt)}"></div>
    ${cap ? `<figcaption class="cap mono">${esc(cap)}</figcaption>` : ''}
  </figure>`;
}

/* four screens to a page, but never a page with a single one left over */
function chunks(list) {
  const out = []; let rest = [...list];
  while (rest.length) {
    const n = rest.length === 5 ? 3 : rest.length <= 4 ? rest.length : 4;
    out.push(rest.slice(0, n)); rest = rest.slice(n);
  }
  return out;
}

const STRIP_LABELS = ['skills', 'built with', 'link', 'live at', 'prototype'];
const toldBody = (t) =>
  t.link ? `<p class="small"><a href="${esc(t.link.href)}">${esc(t.link.text)}</a></p>`
  : t.tags.length ? `<ul class="tags">${t.tags.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`
  : t.paras.map((p) => `<p class="small">${esc(p)}</p>`).join('<div style="height:2.5mm"></div>');

/* ------------------------------------------------------------- page factory */
const pages = [];
const add = (html) => pages.push({ html }) ;                       // returns the new length = page number
const foot = (left) => `<div class="foot"><span>${esc(left)}</span><span class="pg">@@N@@ / @@T@@</span></div>`;

/* ===================================================================== read */
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const tab = await ctx.newPage();
await new Promise((r) => server.listen(4173, r));
const base = 'http://127.0.0.1:4173';

const read = async (url, fn) => {
  await tab.goto(base + url, { waitUntil: 'networkidle' });
  return tab.evaluate(fn);
};

const home = await read('/', `(${readHome.toString()})()`);
const cases = [];
for (const p of PAGES) cases.push({ ...p, ...(await read('/' + p.slug, `(${readCase.toString()})()`)) });
const cardOf = (slug) => home.cards.find((c) => c.id === slug) || {};

/* ==================================================================== build */

/* ---- 1 · cover ----------------------------------------------------------- */
add(`
<section class="page cover">
  <div class="grid-bg"></div>
  <i class="pin" style="left:49.5mm;top:123.75mm"></i>
  <div class="cover-l">
    <p class="mono cover-tag">Portfolio · ${YEAR}</p>
    <h1 class="disp cover-h">Zero to<b>shipped<i class="stop"></i></b></h1>
    <p class="lede">Hands-on product designer with over 11&nbsp;years of experience building 0&nbsp;to&nbsp;1 products for startups and Fortune&nbsp;500s.</p>
    <div class="cover-inside">
      <p class="mono">Five selected projects</p>
      <p class="l">${cases.map((c) => `<span>${esc(c.name)}</span>`).join('')}</p>
    </div>
    <div class="cover-meta">
      <div><span class="mono">Name</span><b>Werner van Huffelen</b></div>
      <div><span class="mono">Role</span><b>Lead Product Designer</b></div>
      <div><span class="mono">Based</span><b>Berlin, Germany</b></div>
    </div>
  </div>
  <div class="cover-r"><img src="${small('assets/t/mono/portrait-moon.webp', 1400, TINT.mat)}" alt="Portrait of Werner van Huffelen"></div>
  <div class="cover-foot">
    <span><a href="https://www.wernervanhuffelen.com/">wernervanhuffelen.com</a></span>
    <span class="sp"><a href="mailto:hello@wernervanhuffelen.com">hello@wernervanhuffelen.com</a></span>
  </div>
</section>`);

const tocSlot = add('') - 1;                                        /* 2 · contents, filled in last */

/* ---- 3 · about ----------------------------------------------------------- */
add(`
<section class="page">
  <div class="about-grid">
    <div style="display:flex;flex-direction:column;min-height:0">
      <p class="mono lab">About</p>
      <p class="say">${display(home.say)}</p>
      <p class="brief" style="margin-top:7mm">${esc(home.bio)}</p>
      <dl class="facts">${home.facts.map((f) => `<div><dt>${esc(f.k)}</dt><dd>${esc(f.v)}</dd></div>`).join('')}</dl>
    </div>
    <div style="display:flex;flex-direction:column;min-height:0">
      <div class="portrait"><img src="${small('assets/t/mono/portrait-moon.webp', 1200, TINT.mat)}" alt="Portrait of Werner van Huffelen"></div>
      <p class="mono lab" style="margin-top:8mm">Experience</p>
      <ol class="xp">${home.xp.map((x) => `<li><span class="y">${esc(x.y)}</span><span><span class="k">${esc(x.k)}</span><span class="v">${esc(x.v)}</span></span></li>`).join('')}</ol>
    </div>
  </div>
  ${foot('Werner van Huffelen · About')}
</section>`);

/* ---- 4 · skills + clients ------------------------------------------------ */
add(`
<section class="page">
  <p class="mono lab">Skills</p>
  <ul class="svc">${home.skills.map((s) => `<li>
      <p class="mono">${esc(s.n)}</p>
      <h3><span class="k">${esc(s.k)}</span></h3>
      <span class="v mono">${esc(s.v)}</span>
      <div class="txt">${s.paras.map((p) => `<p class="small">${esc(p)}</p>`).join('')}</div>
      <ul class="tags">${s.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
    </li>`).join('')}</ul>
  <p class="mono lab" style="margin-top:auto;padding-top:6mm">Clients I worked for</p>
  <ul class="logos">${home.clients.map((c) => `<li><img src="/${c.src}" alt="${esc(c.alt)}"></li>`).join('')}</ul>
  ${foot('Werner van Huffelen · Skills & clients')}
</section>`);

/* ---- 5 · the cases ------------------------------------------------------- */
const openerPage = {};

for (const c of cases) {
  const label = `${c.index} · ${c.kind} · ${c.year}`;
  const runner = `${c.index} ${c.name} · ${c.kind}`;
  const tint = c.tint === 'night' ? 'night' : '';

  openerPage[c.slug] = add(`
<section class="page open" id="case-${c.slug}">
  <div class="open-l">
    <p class="mono">Case ${esc(label)}</p>
    <h2 class="disp open-title">${display(c.title)}</h2>
    <dl class="open-cells">${c.cells.map((x) => `<div><dt>${esc(x.k)}</dt><dd>${esc(x.v)}</dd></div>`).join('')}</dl>
  </div>
  <div class="open-r ${c.tint}">${c.cover ? `<img src="${small(c.cover.src, 1800, TINT[c.tint])}" alt="${esc(c.cover.alt)}">` : ''}</div>
  ${foot(runner)}
</section>`);

  const gallery = [...c.spread.main, ...c.spread.side, ...c.gallery];
  const narrative = c.told.filter((t) => ![...STRIP_LABELS, 'brief'].includes(t.label.toLowerCase()));
  const strip = c.told.filter((t) => STRIP_LABELS.includes(t.label.toLowerCase()));
  const stripHtml = strip.length ? `<div class="cols c-3" style="margin-top:auto;padding-top:6mm;border-top:1px solid var(--line)">
    ${strip.map((t) => `<section><p class="mono" style="margin-bottom:2.5mm">${esc(t.label)}</p>${toldBody(t)}</section>`).join('')}
  </div>` : '';

  /* the brief, its numbers, and — where the words leave room for it rather than a
     sliver — one screen that takes whatever is left */
  const brief = c.told.find((t) => t.label.toLowerCase() === 'brief');
  const two = brief && brief.paras.length > 1;
  const half = two ? Math.ceil(brief.paras.length / 2) : 0;
  const briefDepth = (brief ? brief.paras.join(' ').length / (two ? 2 : 1) : 0) + c.wip.length;
  const hero = briefDepth < 520 ? gallery.shift() : null;
  const col = (ps) => `<div>${ps.map((p) => `<p class="brief">${esc(p)}</p>`).join('<div style="height:4mm"></div>')}</div>`;

  add(`
<section class="page">
  <div class="head"><span class="t">${display(c.title)}</span><span class="mono">Case ${esc(label)}</span></div>
  ${brief ? `<p class="mono lab">Brief</p>
    <div class="cols ${two ? 'c-2' : ''}">${two ? col(brief.paras.slice(0, half)) + col(brief.paras.slice(half)) : col(brief.paras)}</div>` : ''}
  ${c.stats.length ? `<div class="stats n${c.stats.length}" style="margin-top:7mm">
    ${c.stats.map((s) => `<div class="stat"><b>${esc(s.v)}</b><span class="mono">${esc(s.k)}</span></div>`).join('')}</div>` : ''}
  ${c.wip ? `<div class="wip" style="margin-top:6mm"><p class="mono" style="margin-bottom:2mm">Work in progress</p><p class="small">${esc(c.wip)}</p></div>` : ''}
  ${hero ? `<div class="gal g1" style="margin-top:6mm">${figureHtml(hero, 1800, tint)}</div>` : ''}
  ${narrative.length ? '' : stripHtml}
  ${foot(runner)}
</section>`);

  /* process, outcome, my role, what I learned — and the strip beneath them */
  const cols = narrative.length >= 4 ? 4 : narrative.length === 3 ? 3 : 2;
  const narrDepth = narrative.map((t) => t.paras.join(' ')).join(' ').length / cols;
  const second = narrDepth < 320 && gallery.length >= 2 ? gallery.shift() : null;
  if (narrative.length) {
    add(`
<section class="page">
  <div class="head"><span class="t">${display(c.title)}</span><span class="mono">Case ${esc(label)}</span></div>
  <div class="cols c-${cols}" style="align-content:start">
    ${narrative.map((t) => `<section><p class="mono lab">${esc(t.label)}</p>${toldBody(t)}</section>`).join('')}
  </div>
  ${second ? `<div class="gal g1" style="margin-top:7mm">${figureHtml(second, 1800, tint)}</div>` : ''}
  ${stripHtml}
  ${foot(runner)}
</section>`);
  }

  if (c.decisions.length) {
    add(`
<section class="page">
  <div class="head"><span class="t">Key <b>decisions<i class="stop"></i></b></span><span class="mono">${esc(c.name)} · Case ${esc(c.index)}</span></div>
  <div class="decs ${c.decisions.length === 2 ? 'n2' : ''}">
    ${c.decisions.map((d) => `<article class="dec">
      ${d.shots[0] ? `<div class="shot ${d.shots[0].bare ? 'bare' : ''} ${tint}"><img src="${small(d.shots[0].src, 1100, groundOf(d.shots[0], tint))}" alt="${esc(d.shots[0].alt)}"></div>` : ''}
      <p class="mono">${esc(d.n)}</p>
      <h3>${esc(d.head)}</h3>
      <p class="b">${esc(d.text)}</p>
    </article>`).join('')}
  </div>
  ${foot(runner)}
</section>`);
  }

  for (const chunk of chunks(gallery)) {
    const g = `g${chunk.length === 3 ? 3 : chunk.length}`;
    const w = chunk.length === 1 ? 1800 : chunk.length === 2 ? 1500 : 1200;
    add(`
<section class="page">
  <div class="head"><span class="t">${esc(c.name)} <b>screens<i class="stop"></i></b></span><span class="mono">Case ${esc(label)}</span></div>
  <div class="gal ${g}">${chunk.map((s) => figureHtml(s, w, tint)).join('')}</div>
  ${foot(runner)}
</section>`);
  }
}

/* ---- 6 · contact --------------------------------------------------------- */
add(`
<section class="page end dark">
  <div class="grid-bg"></div>
  <p class="mono" style="position:relative;z-index:2">Contact</p>
  <h2 class="disp end-h">${display(home.contact)}</h2>
  <p class="end-mark">Werner van Huffelen<i class="stop"></i></p>
  <div class="end-row">
    <div><span class="mono">E-mail</span><b><a href="mailto:hello@wernervanhuffelen.com">hello@wernervanhuffelen.com</a></b></div>
    <div><span class="mono">Website</span><b><a href="https://www.wernervanhuffelen.com/">wernervanhuffelen.com</a></b></div>
    <div><span class="mono">LinkedIn</span><b><a href="https://www.linkedin.com/in/werner-van-huffelen-0047a842/">werner-van-huffelen</a></b></div>
    <div><span class="mono">Based</span><b>Berlin, Germany</b></div>
  </div>
  ${foot('© ' + YEAR + ' Werner van Huffelen, Berlin')}
</section>`);

/* ---- the contents, now that every page has its number -------------------- */
pages[tocSlot].html = `
<section class="page">
  <h2 class="disp toc-h">Selected <b>work<i class="stop"></i></b></h2>
  <ul class="toc">
    <li><span class="n">—</span><span class="k">About</span><span class="d">Who I am, how I work, and where I have worked</span><span class="pg">${pad(3)}</span></li>
    ${cases.map((c) => `<li>
      <span class="n">${esc(c.index)}</span>
      <span class="k"><a href="#case-${c.slug}">${esc(c.name)}</a></span>
      <span class="d">${esc(cardOf(c.slug).title || '')}<br><span class="mono">${esc(c.kind)} · ${esc(c.year)}</span></span>
      <span class="pg">${pad(openerPage[c.slug])}</span></li>`).join('')}
    <li><span class="n">—</span><span class="k">Contact</span><span class="d">Got an idea that needs building?</span><span class="pg">${pad(pages.length)}</span></li>
  </ul>
  <div class="strip">${cases.map((c) => `<div class="shot ${c.tint === 'night' ? 'night' : ''}" style="background:var(--${c.tint})"><img src="${small(c.cover.src, 700, TINT[c.tint])}" alt=""></div>`).join('')}</div>
  ${foot('Werner van Huffelen · Contents')}
</section>`;

/* ---- stitch and render --------------------------------------------------- */
const total = pages.length;
const body = pages.map((p, i) => p.html.replace('@@N@@', pad(i + 1)).replace('@@T@@', pad(total))).join('\n');

printHtml = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<title>Werner van Huffelen · Portfolio ${YEAR}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@300..700&display=swap">
<link rel="stylesheet" href="/__print.css">
</head><body>${body}</body></html>`;

if (process.argv.includes('--html')) fs.writeFileSync(path.join(HERE, 'preview.html'), printHtml);

await tab.goto(base + '/__print', { waitUntil: 'networkidle' });
await tab.evaluate(() => document.fonts.ready);
await tab.emulateMedia({ media: 'print' });

/* a page that overruns its margin prints over the running foot, so say so */
const spills = await tab.evaluate(() => {
  const out = [];
  document.querySelectorAll('.page').forEach((pg, i) => {
    const limit = pg.getBoundingClientRect().bottom - parseFloat(getComputedStyle(pg).paddingBottom);
    for (const ch of pg.querySelectorAll('*')) {
      if (ch.closest('.foot') || ch.classList.contains('grid-bg')) continue;
      if (ch.children.length) continue;                       // the innermost box only
      const over = Math.round(ch.getBoundingClientRect().bottom - limit);
      if (over > 1) out.push(`page ${i + 1}: ${ch.tagName.toLowerCase()}.${ch.className || '-'} overruns by ${over}px`);
    }
  });
  return out;
});
if (spills.length) console.warn('!  ' + spills.join('\n!  '));

fs.mkdirSync(path.dirname(OUT), { recursive: true });
await tab.pdf({ path: OUT, width: '297mm', height: '210mm', printBackground: true, preferCSSPageSize: true });

await browser.close();
server.close();
console.log(`${OUT}  ·  ${total} pages  ·  ${(fs.statSync(OUT).size / 1048576).toFixed(1)} MB`);
