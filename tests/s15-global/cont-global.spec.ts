import { test, expect } from '@playwright/test';
import { AccountPage } from '../pages/AccountPage';
import { TrackerLoginPage } from '../pages/TrackerLoginPage';
import { CONT_DEMO } from '../auth/cont-demo';

// Sesiunea vine din globalSetup, prin storageState din config
test.describe('Task Tracker – sesiune din globalSetup', () => {
  test('cont.html se deschide direct, fără login', async ({ page }) => {
    const cont = new AccountPage(page);
    await cont.goto();

    await expect(page).toHaveURL(/cont\.html$/);
    await expect(cont.heading).toBeVisible();
  });

  test('contul afișează emailul contului demo', async ({ page }) => {
    const cont = new AccountPage(page);
    await cont.goto();

    await expect(cont.email).toHaveText(CONT_DEMO.email);
    await expect(cont.sessionCreated).not.toBeEmpty();
  });

  test('login.html redirecționează direct în cont', async ({ page }) => {
    const login = new TrackerLoginPage(page);
    const cont = new AccountPage(page);
    await login.goto();

    await expect(page).toHaveURL(/cont\.html$/);
    await expect(cont.heading).toBeVisible();
    await expect(login.submitButton).toBeHidden();
  });
});

import { GLOBAL_FILE } from '../auth/fisiere';

test('deconectarea afectează doar contextul testului', async ({
  page,
  browser,
  baseURL,
}) => {
  const cont = new AccountPage(page);
  const login = new TrackerLoginPage(page);
  await cont.goto();
  await cont.logout();

  await expect(page).toHaveURL(/login\.html$/);
  await expect(login.heading).toBeVisible();

  // Un context nou, din același fișier: sesiunea e intactă
  const altContext = await browser.newContext({
    baseURL,
    storageState: GLOBAL_FILE,
  });
  const altCont = new AccountPage(await altContext.newPage());
  await altCont.goto();
  await expect(altCont.email).toHaveText(CONT_DEMO.email);
  await altContext.close();
});

test('linkul Înapoi duce în Task Tracker și înapoi', async ({ page }) => {
  const cont = new AccountPage(page);
  await cont.goto();
  await cont.backLink.click();

  await expect(page).toHaveURL(/index\.html$/);

  await cont.goto();
  await expect(page).toHaveURL(/cont\.html$/);
  await expect(cont.email).toHaveText(CONT_DEMO.email);
});

test('starea încărcată are cookie-ul și cheia tt-session', async ({
  page,
  context,
}) => {
  const cont = new AccountPage(page);
  await cont.goto();
  await expect(cont.email).toHaveText(CONT_DEMO.email);

  const stare = await context.storageState();
  const cookie = stare.cookies.find((c) => c.name === 'tt_session');
  const intrare = stare.origins
    .flatMap((origine) => origine.localStorage)
    .find((item) => item.name === 'tt-session');

  expect(cookie, 'cookie-ul tt_session').toBeDefined();
  expect(cookie?.path).toBe('/');
  expect(intrare, 'cheia tt-session').toBeDefined();

  const sesiune: { email: string; token: string } = JSON.parse(
    intrare?.value ?? '{}',
  );
  expect(sesiune.email).toBe(CONT_DEMO.email);
  expect(sesiune.token).toBe(cookie?.value);
});
