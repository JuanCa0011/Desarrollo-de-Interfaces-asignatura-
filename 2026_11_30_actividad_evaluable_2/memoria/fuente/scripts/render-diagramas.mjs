// Renderiza los diagramas Mermaid a PNG (2x) con Chrome.
// Uso: node render-diagramas.mjs <projectDir con Playwright> <ruta a mermaid.min.js>
import { createRequire } from 'module';
import { readFileSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(process.argv[2] + '/package.json');
const { chromium } = require('@playwright/test');
const mermaidSrc = readFileSync(process.argv[3], 'utf8');
const { diagrams } = await import(pathToFileURL(path.join(here, '../diagramas/diagramas.mjs')).href);
const outDir = path.join(here, '../img');

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1400, height: 1000 }, deviceScaleFactor: 2.5 });
await page.setContent(`<!doctype html><html><head><meta charset="utf-8">
<style>body{margin:0;background:#fff;font-family:'Segoe UI',Inter,sans-serif}#c{display:inline-block;padding:16px}</style>
</head><body><div id="c"></div></body></html>`);
await page.addScriptTag({ content: mermaidSrc });
await page.evaluate(() => {
  // eslint-disable-next-line no-undef
  mermaid.initialize({
    startOnLoad: false,
    theme: 'base',
    fontFamily: 'Segoe UI, Inter, sans-serif',
    themeVariables: {
      primaryColor: '#eef2ff',
      primaryBorderColor: '#6366f1',
      primaryTextColor: '#1e1b4b',
      lineColor: '#475569',
      secondaryColor: '#f1f5f9',
      tertiaryColor: '#f8fafc',
      fontSize: '21px',
      actorBkg: '#eef2ff',
      actorBorder: '#6366f1',
      noteBkgColor: '#fef9c3',
      noteBorderColor: '#ca8a04',
    },
    flowchart: { curve: 'basis', htmlLabels: true, padding: 10, nodeSpacing: 28, rankSpacing: 38 },
    state: { padding: 6 },
    class: { padding: 6 },
    sequence: { mirrorActors: false, messageMargin: 26, actorMargin: 28, width: 130, boxMargin: 6, messageFontSize: 19, actorFontSize: 19, noteFontSize: 17, wrap: true },
  });
});

for (const [name, def] of Object.entries(diagrams)) {
  const ok = await page.evaluate(async ({ name, def }) => {
    try {
      // eslint-disable-next-line no-undef
      const { svg } = await mermaid.render('m_' + name.replace(/-/g, '_'), def);
      document.getElementById('c').innerHTML = svg;
      return true;
    } catch (e) {
      return String(e);
    }
  }, { name, def });
  if (ok !== true) {
    console.log('ERROR', name, ok);
    continue;
  }
  await page.waitForTimeout(150);
  await (await page.$('#c')).screenshot({ path: path.join(outDir, name + '.png') });
  console.log('ok', name);
}
await browser.close();
