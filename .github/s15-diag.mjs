// Diagnostic: ce vede runner-ul pe login.html (live). Temporar, doar pe ci/verify-s15.
import { chromium } from '@playwright/test';
const url = 'https://tasktracker.qualiadept.eu/login.html';
const out = [];
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  page.on('framenavigated', (f) => { if (f === page.mainFrame()) out.push('nav ' + f.url()); });
  page.on('console', (m) => out.push('console ' + m.type() + ' ' + m.text().slice(0, 200)));
  page.on('pageerror', (e) => out.push('pageerror ' + String(e).slice(0, 300)));
  const r = await page.goto(url, { waitUntil: 'load', timeout: 30000 }).catch((e) => { out.push('goto error ' + e.message.split('\n')[0]); return null; });
  if (r) out.push('status ' + r.status() + ' ' + JSON.stringify(r.headers()).slice(0, 800));
  await page.waitForTimeout(4000);
  out.push('final url ' + page.url() + ' | title ' + (await page.title()));
  out.push('labels ' + (await page.locator('label').allInnerTexts()).join(' / '));
  out.push('email count ' + (await page.getByLabel('Email').count()));
  const html = await page.content();
  out.push('html ' + html.length + '\n' + html.slice(0, 2500));
} finally {
  await browser.close();
}
console.log(out.join('\n'));
