import { test, expect } from '../fixtures/auth';
import { CONT_DEMO } from '../auth/cont-demo';

test('Ex 1 – un login prin formular durează cel puțin 1,2 s', async ({
  loginPage,
  page,
}, testInfo) => {
  const start = Date.now();
  await loginPage.login(CONT_DEMO.email, CONT_DEMO.password);
  await expect(page).toHaveURL(/\/cont\.html$/);
  const durata = Date.now() - start;

  testInfo.annotations.push({
    type: 'durata login',
    description: `${durata} ms`,
  });
  expect(durata).toBeGreaterThanOrEqual(1200);
});

import { AccountPage } from '../pages/AccountPage';

test('Ex 2 – starea salvată deschide contul într-un context nou', async ({
  loginPage,
  page,
  browser,
  baseURL,
}, testInfo) => {
  const cale = testInfo.outputPath('stare.json');

  await loginPage.login(CONT_DEMO.email, CONT_DEMO.password);
  await expect(page).toHaveURL(/\/cont\.html$/);
  await page.context().storageState({ path: cale });

  const context = await browser.newContext({ baseURL, storageState: cale });
  const pagina = await context.newPage();
  const cont = new AccountPage(pagina);

  await cont.goto();
  await expect(pagina).toHaveURL(/\/cont\.html$/);
  await expect(cont.email).toHaveText(CONT_DEMO.email);
  await context.close();
});

import { USER_FILE, STARE_GOALA } from '../auth/fisiere';

test.describe('Ex 4 – utilizator autentificat', () => {
  test.use({ storageState: USER_FILE });

  test('Ex 4 – utilizatorul ajunge direct în cont', async ({ cont }) => {
    await expect(cont.heading).toBeVisible();
    await expect(cont.email).toHaveText(CONT_DEMO.email);
    await expect(cont.sessionCreated).not.toBeEmpty();
  });

  test('Ex 4 – cookie-ul și localStorage au același token', async ({
    cont,
    context,
  }) => {
    await expect(cont.email).toHaveText(CONT_DEMO.email);

    const cookies = await context.cookies();
    const cookie = cookies.find((c) => c.name === 'tt_session');
    const json = await cont.page.localStorage.getItem('tt-session');
    const sesiune: { token: string } = JSON.parse(json ?? '{}');

    expect(sesiune.token).toMatch(/^tt-/);
    expect(cookie?.value).toBe(sesiune.token);
    expect(cookie?.path).toBe('/');
  });
});

test.describe('Ex 4 – vizitator fără sesiune', () => {
  test.use({ storageState: STARE_GOALA });

  test('Ex 4 – vizitatorul e trimis de la cont la login', async ({
    cont,
    page,
  }) => {
    await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
    await expect(cont.heading).toBeHidden();
  });

  test('Ex 4 – vizitatorul se autentifică din formular', async ({
    loginPage,
    page,
  }) => {
    await expect(loginPage.heading).toBeVisible();
    await loginPage.login(CONT_DEMO.email, CONT_DEMO.password);
    await expect(page).toHaveURL(/\/cont\.html$/);
    await expect(page).toHaveTitle('Contul meu – QA Task Tracker');
  });
});

test.describe('Ex 5 – stare stricată', () => {
  test.use({ storageState: USER_FILE });

  test('Ex 5 – alt token în cookie trimite la login', async ({
    cont,
    context,
    page,
    baseURL,
  }) => {
    if (!baseURL) throw new Error('Lipsește baseURL în config');

    await expect(cont.email).toHaveText(CONT_DEMO.email);

    await context.addCookies([
      {
        name: 'tt_session',
        value: 'tt-token-fals',
        domain: new URL(baseURL).hostname,
        path: '/',
      },
    ]);
    await cont.goto();

    await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
  });

  test('Ex 5 – fără cookie, localStorage singur nu ajunge', async ({
    cont,
    context,
    page,
  }) => {
    await expect(cont.email).toHaveText(CONT_DEMO.email);

    await context.clearCookies();
    await cont.goto();

    await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
  });
});

import { TrackerLoginPage } from '../pages/TrackerLoginPage';

test.describe('Ex 6 – două roluri în același test', () => {
  test.use({ storageState: USER_FILE });

  test('Ex 6 – utilizatorul și vizitatorul nu se încurcă', async ({
    cont,
    vizitator,
  }) => {
    const contVizitator = new AccountPage(vizitator);
    const loginVizitator = new TrackerLoginPage(vizitator);

    await test.step('Utilizatorul e în cont', async () => {
      await expect(cont.email).toHaveText(CONT_DEMO.email);
    });

    await test.step('Vizitatorul e trimis la login', async () => {
      await contVizitator.goto();
      await expect(vizitator).toHaveURL(/login\.html\?next=cont\.html$/);
      await expect(loginVizitator.heading).toBeVisible();
      await expect(loginVizitator.demoCredentials).toBeVisible();
    });

    await test.step('Vizitatorul nu are cookie de sesiune', async () => {
      const cookies = await vizitator.context().cookies();
      const sesiune = cookies.find((c) => c.name === 'tt_session');
      expect(sesiune).toBeUndefined();
    });

    await test.step('Utilizatorul are tot sesiunea lui', async () => {
      await cont.goto();
      await expect(cont.email).toHaveText(CONT_DEMO.email);
    });
  });
});
