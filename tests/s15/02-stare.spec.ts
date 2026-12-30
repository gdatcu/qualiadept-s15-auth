import { test, expect, type Page } from '@playwright/test';
import { TrackerLoginPage } from '../pages/TrackerLoginPage';
import { AccountPage } from '../pages/AccountPage';
import { CONT_DEMO } from '../auth/cont-demo';

// Aceiași pași ca în setup: login, apoi așteptăm pagina contului
async function intraInCont(page: Page) {
  const login = new TrackerLoginPage(page);
  await login.goto();
  await login.login(CONT_DEMO.email, CONT_DEMO.password);
  await expect(page).toHaveURL(/cont\.html$/);
}

test('salvez starea în fișier și o refolosesc', async ({
  page,
  browser,
  baseURL,
}, testInfo) => {
  await intraInCont(page);
  const cont = new AccountPage(page);
  await expect(cont.email).toHaveText(CONT_DEMO.email);

  // Fișier temporar, doar al acestui test (sub test-results/)
  const cale = testInfo.outputPath('stare.json');
  await page.context().storageState({ path: cale });

  const context = await browser.newContext({ baseURL, storageState: cale });
  const pagina = await context.newPage();
  const contNou = new AccountPage(pagina);
  await contNou.goto();

  await expect(pagina).toHaveURL(/cont\.html$/);
  await expect(contNou.email).toHaveText(CONT_DEMO.email);
  await context.close();
});

test('storageState fără path întoarce un obiect', async ({
  page,
  browser,
  baseURL,
}) => {
  await intraInCont(page);

  const stare = await page.context().storageState();
  const numeCookie = stare.cookies.map((c) => c.name);
  expect(numeCookie).toContain('tt_session');

  const context = await browser.newContext({ baseURL, storageState: stare });
  const pagina = await context.newPage();
  const cont = new AccountPage(pagina);
  await cont.goto();

  await expect(cont.email).toHaveText(CONT_DEMO.email);
  await context.close();
});

test('două contexte noi pornesc din același fișier', async ({
  page,
  browser,
  baseURL,
}, testInfo) => {
  await intraInCont(page);
  const cale = testInfo.outputPath('sesiune-comuna.json');
  await page.context().storageState({ path: cale });

  for (const eticheta of ['primul', 'al doilea']) {
    const context = await browser.newContext({ baseURL, storageState: cale });
    const pagina = await context.newPage();
    const cont = new AccountPage(pagina);
    await cont.goto();

    await expect(pagina, `Contextul ${eticheta}`).toHaveURL(/cont\.html$/);
    await expect(cont.email).toHaveText(CONT_DEMO.email);
    await context.close();
  }
});

type SesiuneTT = { email: string; token: string };

function origine(baseURL: string | undefined): string {
  if (!baseURL) throw new Error('Lipsește baseURL în config');
  return new URL(baseURL).origin;
}

test('fotografia are cookie-ul și cheia sesiunii', async ({
  page,
  baseURL,
}) => {
  await intraInCont(page);
  const stare = await page.context().storageState();

  const cookie = stare.cookies.find((c) => c.name === 'tt_session');
  expect(cookie?.path).toBe('/');
  expect(cookie?.httpOnly).toBe(false);

  const aplicatia = stare.origins.find((o) => o.origin === origine(baseURL));
  const intrare = aplicatia?.localStorage.find(
    (i) => i.name === 'tt-session',
  );
  expect(intrare).toBeDefined();

  const sesiune = JSON.parse(intrare?.value ?? '{}') as SesiuneTT;
  expect(sesiune.email).toBe(CONT_DEMO.email);
  expect(cookie?.value).toBe(sesiune.token);
});

test('valoarea din localStorage este un JSON complet', async ({
  page,
  baseURL,
}) => {
  await intraInCont(page);
  const stare = await page.context().storageState();

  const intrare = stare.origins
    .find((o) => o.origin === origine(baseURL))
    ?.localStorage.find((i) => i.name === 'tt-session');
  const sesiune = JSON.parse(intrare?.value ?? '{}') as SesiuneTT;

  expect(Object.keys(sesiune)).toEqual(
    expect.arrayContaining(['email', 'token', 'createdAt', 'expiresAt']),
  );
  expect(sesiune.token).toMatch(/^tt-/);

  const cookie = stare.cookies.find((c) => c.name === 'tt_session');
  expect(cookie?.sameSite).toBe('Lax');
});
