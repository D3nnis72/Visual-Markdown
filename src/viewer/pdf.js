import { writeFile } from 'node:fs/promises';
import { launch } from 'puppeteer-core';
import { findChrome } from './diagrams.js';

/** Prints a static page from renderPrint to PDF with Chrome. Diagrams are SVG already, so nothing has to load. */
export async function printPdf(html, target) {
  const browser = await launch({ executablePath: await findChrome(), headless: true });
  try {
    const page = await browser.newPage();
    await page.setRequestInterception(true);
    page.on('request', request => (request.url().startsWith('data:') ? request.continue() : request.abort()));
    await page.setContent(html, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    const pdf = await page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true });
    if (target) await writeFile(target, pdf);
    return pdf;
  } finally {
    await browser.close();
  }
}
