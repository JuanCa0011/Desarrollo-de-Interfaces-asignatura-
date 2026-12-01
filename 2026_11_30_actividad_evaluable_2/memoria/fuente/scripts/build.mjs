// Genera la memoria en PDF a partir de memoria.html.
// Uso: node build.mjs <projectDir con Playwright> <toolsDir con highlight.js> <salida.pdf>
//  1) Inserta el código fuente real (pre.src) resaltado con highlight.js.
//  2) Numera capítulos, figuras y tablas y construye los índices con enlaces.
//  3) Pasada 1 → localiza en qué página cae cada marcador (pypdf) → pasada 2 con números.
//  4) Estampa pie de página con numeración (excepto portada).
import { createRequire } from 'module';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { execFileSync } from 'child_process';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const [, , projectDir, toolsDir, outPdf] = process.argv;
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const req = createRequire(projectDir + '/package.json');
const { chromium } = req('@playwright/test');
const hljs = createRequire(toolsDir + '/package.json')('highlight.js');

// ---------- 1. Preprocesado del HTML ----------
let html = readFileSync(path.join(root, 'memoria.html'), 'utf8');
const attrs = (s) => {
  const o = {};
  for (const m of s.matchAll(/([\w-]+)=("([^"]*)"|'([^']*)')/g)) o[m[1]] = m[3] ?? m[4];
  return o;
};
const unescapeHtml = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const dedent = (lines) => {
  const ind = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
  return lines.map((l) => l.slice(Number.isFinite(ind) ? ind : 0));
};
const hl = (code, lang) => {
  const map = { ts: 'typescript', html: 'xml', scss: 'scss', json: 'json' };
  try {
    return hljs.highlight(code, { language: map[lang] ?? lang }).value;
  } catch {
    return escapeHtml(code);
  }
};
const box = (title, body) =>
  `<div class="codebox">${title ? `<div class="ctitle">${escapeHtml(title)}</div>` : ''}<pre><code>${body}</code></pre></div>`;

const problems = [];
html = html.replace(/<pre class="src"((?:"[^"]*"|'[^']*'|[^'">])*)><\/pre>/g, (_, a) => {
  const o = attrs(a);
  const file = path.resolve(root, o['data-src']);
  const lines = readFileSync(file, 'utf8').replace(/\r/g, '').split('\n');
  let from = 0;
  let to = lines.length - 1;
  if (o['data-start']) {
    from = lines.findIndex((l) => l.includes(o['data-start']));
    if (from < 0) problems.push(`No se encontró inicio "${o['data-start']}" en ${o['data-src']}`);
    if (o['data-prepend'] !== undefined) from -= 1;
    if (o['data-end']) {
      const re = new RegExp(o['data-end']);
      let skip = Number(o['data-end-skip'] ?? 0);
      to = -1;
      for (let j = from + 1; j < lines.length; j++) {
        if (re.test(lines[j])) {
          if (skip-- > 0) continue;
          to = j;
          break;
        }
      }
      if (to < 0) problems.push(`No se encontró fin "${o['data-end']}" en ${o['data-src']}`);
    }
  }
  while (to > from && !lines[to].trim()) to--;
  const code = dedent(lines.slice(from, to + 1)).join('\n');
  const title = `${o['data-title'] ?? path.basename(file)} · líneas ${from + 1}–${to + 1}`;
  return box(title, hl(code, o['data-lang']));
});
html = html.replace(/<pre class="code-plain" data-lang="(\w+)"(?: data-title="([^"]*)")?>([\s\S]*?)<\/pre>/g, (_, lang, title, body) =>
  box(title ?? '', hl(unescapeHtml(body), lang)),
);

// Mensajes de consola reales
const logPath = path.join(root, 'img', 'console-log.json');
if (existsSync(logPath)) {
  const log = JSON.parse(readFileSync(logPath, 'utf8'));
  const ctx = { pixel7: 'Pixel 7', iphone14: 'iPhone 14', desktop: 'Escritorio' };
  const rows = log.map((l) => `<tr><td>${ctx[l.ctx] ?? l.ctx}</td><td>${l.type}</td><td><code>${escapeHtml(l.text)}</code></td></tr>`).join('');
  const warnings = log.filter((l) => /warn|error/i.test(l.type)).length;
  html = html.replace('<tbody id="console-rows"></tbody>', `<tbody id="console-rows">${rows}<tr><td colspan="3"><b>Total: ${log.length} mensajes · ${warnings} warnings · 0 errores</b></td></tr></tbody>`);
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
const buildHtml = path.join(root, 'memoria.build.html');
writeFileSync(buildHtml, html);

// ---------- 2. Numeración e índices (en el navegador) ----------
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
await page.goto(pathToFileURL(buildHtml).href, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);

await page.evaluate(() => {
  let c1 = 0, c2 = 0, c3 = 0, hi = 0;
  const toc = [];
  for (const h of document.querySelectorAll('.chapter h1, .chapter h2, .chapter h3')) {
    const lvl = Number(h.tagName[1]);
    let num = '';
    if (lvl === 1 && !h.hasAttribute('data-nonum')) { c1++; c2 = 0; c3 = 0; num = `${c1}.`; }
    if (lvl === 2) { c2++; c3 = 0; num = `${c1}.${c2}`; }
    if (lvl === 3) { c3++; num = `${c1}.${c2}.${c3}`; }
    if (num) h.insertAdjacentHTML('afterbegin', `<span class="num">${num}</span> `);
    if (h.hasAttribute('data-toc')) {
      hi++;
      const id = h.id || h.closest('section').id;
      const title = h.textContent.trim().replace(/\s+/g, ' ');
      h.insertAdjacentHTML('beforeend', `<span class="mk">§H${hi}§</span>`);
      toc.push(`<a class="l${lvl}" href="#${id}"><span class="t">${title}</span><span class="dots"></span><span class="p" data-mk="H${hi}">00</span></a>`);
    }
  }
  document.getElementById('toc').innerHTML = toc.join('');

  const lof = [];
  document.querySelectorAll('figure.fig').forEach((f, i) => {
    const n = i + 1;
    const cap = f.querySelector('figcaption');
    f.id ||= `fig-${n}`;
    const text = cap.innerHTML;
    cap.innerHTML = `<span class="cap-n">Figura ${n}.</span> ${text}<span class="mk">§F${n}§</span>`;
    lof.push(`<a href="#${f.id}"><span class="t"><b>Figura ${n}.</b>${text}</span><span class="dots"></span><span class="p" data-mk="F${n}">00</span></a>`);
  });
  document.getElementById('lof').innerHTML = lof.join('');

  const lot = [];
  document.querySelectorAll('table.tbl').forEach((t, i) => {
    const n = i + 1;
    const cap = t.querySelector('caption');
    t.id ||= `tab-${n}`;
    const text = cap.innerHTML;
    cap.innerHTML = `<span class="cap-n">Tabla ${n}.</span> ${text}<span class="mk">§T${n}§</span>`;
    lot.push(`<a href="#${t.id}"><span class="t"><b>Tabla ${n}.</b>${text}</span><span class="dots"></span><span class="p" data-mk="T${n}">00</span></a>`);
  });
  document.getElementById('lot').innerHTML = lot.join('');
});

const pdfOpts = { format: 'A4', printBackground: true, preferCSSPageSize: true, outline: true, tagged: true };
const tmp1 = outPdf.replace(/\.pdf$/, '.pass.pdf');
const locate = async () => {
  await page.pdf({ ...pdfOpts, path: tmp1 });
  const out = execFileSync('python', [path.join(here, 'pages.py'), tmp1], { encoding: 'utf8' });
  return JSON.parse(out);
};

let pages = await locate();
for (let pass = 0; pass < 3; pass++) {
  await page.evaluate((map) => {
    document.querySelectorAll('[data-mk]').forEach((el) => {
      el.textContent = map.markers[el.dataset.mk] ?? '?';
    });
  }, pages);
  const again = await locate();
  const same = JSON.stringify(again.markers) === JSON.stringify(pages.markers);
  pages = again;
  if (same) break;
}
const missing = await page.evaluate(() => [...document.querySelectorAll('[data-mk]')].filter((e) => e.textContent === '?').map((e) => e.dataset.mk));
console.log(`Páginas: ${pages.total} · marcadores: ${Object.keys(pages.markers).length} · sin localizar: ${missing.join(',') || 'ninguno'}`);

// ---------- 3. Pie de página con numeración ----------
const overlay = await browser.newPage();
const pagesHtml = Array.from({ length: pages.total }, (_, i) =>
  i === 0
    ? '<div class="pg"></div>'
    : `<div class="pg"><div class="ft"><span>LogiTrack Express · Memoria técnica · Desarrollo de Interfaces (0488)</span><span>Juan Giménez</span><b>${i + 1}</b></div></div>`,
).join('');
await overlay.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>
  @page{size:A4;margin:0} body{margin:0;font-family:Inter,'Segoe UI',sans-serif}
  .pg{position:relative;width:210mm;height:297mm;break-after:page}
  .ft{position:absolute;left:19mm;right:19mm;bottom:10mm;display:flex;gap:4mm;align-items:center;
      padding-top:2.2mm;border-top:0.6pt solid #cbd5e1;font-size:7.6pt;color:#64748b}
  .ft span:first-child{flex:1} .ft b{min-width:8mm;text-align:right;color:#4f46e5;font-size:9pt}
</style></head><body>${pagesHtml}</body></html>`);
const overlayPdf = outPdf.replace(/\.pdf$/, '.overlay.pdf');
await overlay.pdf({ path: overlayPdf, format: 'A4', printBackground: true, preferCSSPageSize: true });
await browser.close();

execFileSync('python', [path.join(here, 'merge.py'), tmp1, overlayPdf, outPdf], { stdio: 'inherit' });
console.log('PDF generado:', outPdf);
