import { access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { launch } from 'puppeteer-core';
import * as vega from 'vega';
import { compile } from 'vega-lite';
import { mermaidCss } from './theme.js';

const chromePaths = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);

async function findChrome() {
  for (const path of chromePaths) {
    try {
      await access(path);
      return path;
    } catch {
      // Try the next installed browser.
    }
  }
  throw new Error('Für Mermaid wird Chrome oder Chromium benötigt. CHROME_PATH kann den Pfad angeben.');
}

export async function renderChart(source) {
  const { spec } = compile(JSON.parse(source));
  const loader = vega.loader();
  loader.load = async () => { throw new Error('Daten für das Diagramm müssen im Dokument stehen.'); };
  const chart = new vega.View(vega.parse(spec), { loader, renderer: 'none' });
  try {
    return await chart.toSVG();
  } finally {
    chart.finalize();
  }
}

export function createMermaidRenderer() {
  let browser;
  let page;
  let id = 0;
  return {
    async render(source) {
      if (!page) {
        browser = await launch({ executablePath: await findChrome(), headless: true });
        page = await browser.newPage();
        await page.setRequestInterception(true);
        page.on('request', request => request.abort());
        await page.addScriptTag({
          path: fileURLToPath(new URL('./mermaid.min.js', import.meta.resolve('mermaid'))),
        });
        await page.evaluate(() => window.mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          theme: 'neutral',
          fontFamily: 'ui-sans-serif, -apple-system, BlinkMacSystemFont, sans-serif',
          flowchart: { htmlLabels: false, curve: 'linear' },
        }));
      }
      return page.evaluate(async (definition, key, theme) => {
        const { svg } = await window.mermaid.render(key, definition);
        const image = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement;
        const style = image.ownerDocument.createElementNS(image.namespaceURI, 'style');
        style.textContent = theme;
        image.prepend(style);
        return new XMLSerializer().serializeToString(image);
      }, source, `diagram-${++id}`, await mermaidCss);
    },
    async close() {
      await browser?.close();
    },
  };
}
