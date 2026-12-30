import { test, expect } from '@playwright/test';
import { TrackerLoginPage } from '../pages/TrackerLoginPage';
import { AccountPage } from '../pages/AccountPage';
import { CONT_DEMO } from '../auth/cont-demo';
import { USER_FILE, STARE_GOALA } from '../auth/fisiere';

// USER_FILE îl scrie proiectul setup (cap. 3); s15-exemple depinde de el

test.describe('pornesc cu sesiunea din setup', () => {
  test.use({ storageState: USER_FILE });

  test('cont.html se deschide direct, fără login', async ({ page }) => {
    const cont = new AccountPage(page);
    await cont.goto();

    await expect(page).toHaveURL(/cont\.html$/);
    await expect(cont.heading).toBeVisible();
    await expect(cont.email).toHaveText(CONT_DEMO.email);
  });

  test('deconectarea strică doar copia acestui test', async ({ page }) => {
    const cont = new AccountPage(page);
    await cont.goto();
    await cont.logout();
    await expect(page).toHaveURL(/login\.html$/);

    // În ACEST context sesiunea a dispărut; fișierul a rămas neatins
    await cont.goto();
    await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
  });
});

test('context nou din USER_FILE, cu baseURL explicit', async ({
  page,
  browser,
  baseURL,
}) => {
  // Pagina implicită: s15-exemple nu are storageState pe proiect
  const contVizitator = new AccountPage(page);
  await contVizitator.goto();
  await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);

  const context = await browser.newContext({
    baseURL,
    storageState: USER_FILE,
  });
  const pagina = await context.newPage();
  const cont = new AccountPage(pagina);
  await cont.goto();

  await expect(pagina).toHaveURL(/cont\.html$/);
  await expect(cont.email).toHaveText(CONT_DEMO.email);
  await context.close();
});

test.describe('vizitator cu stare goală', () => {
  test.use({ storageState: STARE_GOALA });

  test('cont.html trimite vizitatorul la login', async ({ page }) => {
    const cont = new AccountPage(page);
    const login = new TrackerLoginPage(page);
    await cont.goto();

    await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
    await expect(login.heading).toBeVisible();
    await expect(login.demoCredentials).toBeVisible();
  });

  test('vizitatorul nu are cookie-ul de sesiune', async ({
    page,
    context,
  }) => {
    const login = new TrackerLoginPage(page);
    await login.goto();
    await expect(login.emailInput).toBeVisible();

    const cookies = await context.cookies();
    const nume = cookies.map((c) => c.name);
    expect(nume).not.toContain('tt_session');
  });
});

test.describe('vizitator care se autentifică singur', () => {
  test.use({ storageState: STARE_GOALA });

  test('vizitatorul se autentifică doar în contextul lui', async ({
    page,
    context,
  }) => {
    const login = new TrackerLoginPage(page);
    const cont = new AccountPage(page);
    await login.goto();
    await login.login(CONT_DEMO.email, CONT_DEMO.password);

    await expect(page).toHaveURL(/cont\.html$/);
    await expect(cont.email).toHaveText(CONT_DEMO.email);

    const cookies = await context.cookies();
    const nume = cookies.map((c) => c.name);
    expect(nume).toContain('tt_session');
  });
});

test.describe('citesc sesiunea fără page.evaluate', () => {
  test.use({ storageState: USER_FILE });

  test('cookie-ul și localStorage poartă același token', async ({
    page,
    context,
  }) => {
    const cont = new AccountPage(page);
    await cont.goto();
    await expect(cont.email).toHaveText(CONT_DEMO.email);

    const cookies = await context.cookies();
    const cookie = cookies.find((c) => c.name === 'tt_session');
    const brut = await page.localStorage.getItem('tt-session');
    expect(brut).not.toBeNull();

    const sesiune = JSON.parse(brut ?? '{}') as { token: string };
    expect(cookie?.value).toBe(sesiune.token);
    expect(cookie?.httpOnly).toBe(false);
  });
});

import fs from 'node:fs';

type CookieSalvat = { name: string; expires: number };

test('cookie-ul din USER_FILE expiră în cel mult 8 ore', async () => {
  const text = fs.readFileSync(USER_FILE, 'utf-8');
  const stare = JSON.parse(text) as { cookies: CookieSalvat[] };
  const cookie = stare.cookies.find((c) => c.name === 'tt_session');

  // expires este în secunde (Unix), Date.now() în milisecunde
  const acum = Date.now() / 1000;
  expect(cookie?.expires).toBeGreaterThan(acum);
  expect(cookie?.expires).toBeLessThanOrEqual(acum + 8 * 60 * 60);
});
