import { test, expect } from '@playwright/test';
import { AccountPage } from '../pages/AccountPage';
import { USER_FILE } from '../auth/fisiere';

// Fiecare test strică altfel COPIA lui; USER_FILE rămâne neatins
test.use({ storageState: USER_FILE });

function gazda(baseURL: string | undefined): string {
  if (!baseURL) throw new Error('Lipsește baseURL în config');
  return new URL(baseURL).hostname;
}

test('doar localStorage, fără cookie: înapoi la login', async ({
  page,
  context,
}) => {
  await context.clearCookies();

  const cont = new AccountPage(page);
  await cont.goto();
  await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
});

test('doar cookie, fără localStorage: înapoi la login', async ({
  page,
}) => {
  const cont = new AccountPage(page);
  await cont.goto();
  await expect(cont.email).toBeVisible();

  // Pagina e deja pe originea aplicației: ștergem cheia de acolo
  await page.evaluate(() => {
    window.localStorage.removeItem('tt-session');
  });
  await cont.goto();
  await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
});

test('token diferit în cookie: înapoi la login', async ({
  page,
  context,
  baseURL,
}) => {
  // Întâi ștergem cookie-ul bun, ca să nu rămână două cu același nume
  await context.clearCookies();
  await context.addCookies([
    {
      name: 'tt_session',
      value: 'tt-token-gresit',
      domain: gazda(baseURL),
      path: '/',
    },
  ]);

  const cont = new AccountPage(page);
  await cont.goto();
  await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
});

test('sesiune expirată: înapoi la login', async ({ page, context }) => {
  // Rulează în pagină înaintea scripturilor ei, la fiecare navigare
  await context.addInitScript(() => {
    const brut = window.localStorage.getItem('tt-session');
    if (brut === null) return;
    const sesiune: { createdAt: unknown; expiresAt: unknown } =
      JSON.parse(brut);
    // createdAt este în trecut, deci sesiunea a expirat deja
    sesiune.expiresAt = sesiune.createdAt;
    window.localStorage.setItem('tt-session', JSON.stringify(sesiune));
  });

  const cont = new AccountPage(page);
  await cont.goto();
  await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
});

test('JSON stricat în localStorage: înapoi la login', async ({
  page,
}) => {
  const cont = new AccountPage(page);
  await cont.goto();
  await expect(cont.email).toBeVisible();

  await page.evaluate(() => {
    window.localStorage.setItem('tt-session', 'nu-este-json');
  });
  await cont.goto();
  await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
});

test('jumătăți de stare construite ca obiect', async ({
  context,
  browser,
  baseURL,
}) => {
  const stare = await context.storageState();
  const jumatati = {
    'doar cookies': { ...stare, origins: [] },
    'doar origins': { ...stare, cookies: [] },
  };

  for (const [eticheta, jumatate] of Object.entries(jumatati)) {
    const altul = await browser.newContext({
      baseURL,
      storageState: jumatate,
    });
    const pagina = await altul.newPage();
    await new AccountPage(pagina).goto();

    await expect(pagina, eticheta).toHaveURL(
      /login\.html\?next=cont\.html$/,
    );
    await altul.close();
  }
});

import type { Browser } from '@playwright/test';
import { TrackerLoginPage } from '../pages/TrackerLoginPage';
import { CONT_DEMO } from '../auth/cont-demo';
import { STARE_GOALA } from '../auth/fisiere';

async function sesiuneNoua(browser: Browser, baseURL?: string) {
  const context = await browser.newContext({
    baseURL,
    storageState: STARE_GOALA,
  });
  const pagina = await context.newPage();
  const login = new TrackerLoginPage(pagina);
  await login.goto();
  await login.login(CONT_DEMO.email, CONT_DEMO.password);
  await expect(pagina).toHaveURL(/cont\.html$/);

  const stare = await context.storageState();
  await context.close();
  return stare;
}

test('cookie de la A și localStorage de la B', async ({
  browser,
  baseURL,
}) => {
  const a = await sesiuneNoua(browser, baseURL);
  const b = await sesiuneNoua(browser, baseURL);

  const tokenA = a.cookies.find((c) => c.name === 'tt_session')?.value;
  const tokenB = b.cookies.find((c) => c.name === 'tt_session')?.value;
  expect(tokenA).toBeDefined();
  expect(tokenA).not.toBe(tokenB);

  const amestec = { cookies: a.cookies, origins: b.origins };
  const context = await browser.newContext({
    baseURL,
    storageState: amestec,
  });
  const pagina = await context.newPage();
  await new AccountPage(pagina).goto();

  await expect(pagina).toHaveURL(/login\.html\?next=cont\.html$/);
  await context.close();
});
