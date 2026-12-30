import { test, expect, type Page, type Locator } from '@playwright/test';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
// Folosite din 1.3 (harta paginilor de autentificare)
import { TrackerLoginPage } from '../pages/TrackerLoginPage';
import { AccountPage } from '../pages/AccountPage';
import { CONT_DEMO } from '../auth/cont-demo';

test.describe('Contexte izolate: fiecare test are browserul lui', () => {
  test('testul 1 își scrie un cookie propriu', async ({
    page,
    context,
  }) => {
    const tracker = new TaskTrackerPage(page);
    await tracker.goto();

    await context.addCookies([
      { name: 'demo_s15', value: 'testul-1', url: page.url() },
    ]);
    const cookies = await context.cookies();

    expect(cookies.map((c) => c.name)).toContain('demo_s15');
  });

  test('testul 2 nu vede cookie-ul testului 1', async ({
    page,
    context,
  }) => {
    const tracker = new TaskTrackerPage(page);
    await tracker.goto();

    const cookies = await context.cookies();

    expect(cookies.map((c) => c.name)).not.toContain('demo_s15');
  });
});

test.describe('Izolare: localStorage nu trece între teste', () => {
  test('testul 3 scrie o cheie în localStorage', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    await tracker.goto();

    await page.evaluate(() => localStorage.setItem('demo-s15', 'testul-3'));
    const valoare = await page.evaluate(() =>
      localStorage.getItem('demo-s15'),
    );

    expect(valoare).toBe('testul-3');
  });

  test('testul 4 nu găsește cheia testului 3', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    await tracker.goto();

    const valoare = await page.evaluate(() =>
      localStorage.getItem('demo-s15'),
    );

    expect(valoare).toBeNull();
  });
});

// Extindere locală (doar în acest fișier): în timpul verificării,
// butonul de login își schimbă numele în „Se verifică...”
class LoginCuVerificare extends TrackerLoginPage {
  readonly checkingButton: Locator;

  constructor(page: Page) {
    super(page);
    this.checkingButton = page.getByRole('button', {
      name: 'Se verifică...',
    });
  }
}

test.describe('Harta autentificării în Task Tracker v1.3', () => {
  test('login.html afișează formularul și contul demo', async ({
    page,
  }) => {
    const login = new TrackerLoginPage(page);
    await login.goto();

    await expect(page).toHaveTitle('Autentificare – QA Task Tracker');
    await expect(login.heading).toBeVisible();
    await expect(login.demoCredentials).toContainText(CONT_DEMO.email);
    await expect(login.emailInput).toBeEditable();
    await expect(login.passwordInput).toBeEditable();
    await expect(login.submitButton).toBeEnabled();
    await expect(login.errorMessage).toBeHidden();
  });

  test('parola greșită afișează alerta de eroare', async ({ page }) => {
    const login = new TrackerLoginPage(page);
    await login.goto();
    await login.login(CONT_DEMO.email, 'parola-gresita');

    await expect(login.errorMessage).toHaveText(
      'Email sau parolă greșită.',
    );
    await expect(login.submitButton).toBeEnabled();
    await expect(page).toHaveURL(/login\.html$/);
  });

  test('butonul arată Se verifică în timpul verificării', async ({
    page,
  }) => {
    const login = new LoginCuVerificare(page);
    await login.goto();
    await login.login(CONT_DEMO.email, CONT_DEMO.password);

    // Cele ~1,2 s de verificare: buton dezactivat, cu alt nume
    await expect(login.checkingButton).toBeDisabled();
    await expect(page).toHaveURL(/cont\.html$/);
  });

  test('cont.html fără sesiune trimite la login', async ({ page }) => {
    const cont = new AccountPage(page);
    const login = new TrackerLoginPage(page);
    await cont.goto();

    await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
    await expect(login.heading).toBeVisible();
  });

  test('login reușit duce în cont, cu emailul afișat', async ({
    page,
  }) => {
    const login = new TrackerLoginPage(page);
    const cont = new AccountPage(page);
    await login.goto();
    await login.login(CONT_DEMO.email, CONT_DEMO.password);

    await expect(page).toHaveURL(/cont\.html$/);
    await expect(cont.heading).toBeVisible();
    await expect(cont.email).toHaveText(CONT_DEMO.email);
    await expect(cont.sessionCreated).not.toBeEmpty();
  });

  test('next=index.html duce la pagina principală', async ({ page }) => {
    const login = new TrackerLoginPage(page);
    const tracker = new TaskTrackerPage(page);
    await page.goto('/login.html?next=index.html');
    await login.login(CONT_DEMO.email, CONT_DEMO.password);

    await expect(page).toHaveURL(/index\.html$/);
    await expect(tracker.rows).toHaveCount(5);
  });

  test('deconectarea șterge sesiunea și duce la login', async ({
    page,
  }) => {
    const login = new TrackerLoginPage(page);
    const cont = new AccountPage(page);
    await login.goto();
    await login.login(CONT_DEMO.email, CONT_DEMO.password);
    await expect(cont.email).toHaveText(CONT_DEMO.email);

    await cont.logout();
    await expect(page).toHaveURL(/login\.html$/);
    await expect(login.heading).toBeVisible();

    // Sesiunea a dispărut: contul cere din nou autentificare
    await cont.goto();
    await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
  });
});

test('emailul cu spații în jur este acceptat', async ({ page }) => {
  const login = new TrackerLoginPage(page);
  const cont = new AccountPage(page);
  await login.goto();
  await login.login(`  ${CONT_DEMO.email}  `, CONT_DEMO.password);

  await expect(page).toHaveURL(/cont\.html$/);
  await expect(cont.email).toHaveText(CONT_DEMO.email);
});

test.describe('Unde stă sesiunea Task Tracker', () => {
  test('cookie-ul și localStorage au același token', async ({
    page,
    context,
  }) => {
    const login = new TrackerLoginPage(page);
    await login.goto();
    await login.login(CONT_DEMO.email, CONT_DEMO.password);
    await expect(page).toHaveURL(/cont\.html$/);

    const cookies = await context.cookies();
    const cookie = cookies.find((c) => c.name === 'tt_session');
    const brut = await page.evaluate(() =>
      localStorage.getItem('tt-session'),
    );
    const sesiune: { email: string; token: string } = JSON.parse(
      brut ?? '{}',
    );

    expect(cookie?.value).toMatch(/^tt-/);
    expect(cookie?.httpOnly).toBe(false);
    expect(sesiune.email).toBe(CONT_DEMO.email);
    expect(sesiune.token).toBe(cookie?.value);
  });

  test('fără cookie, contul cere din nou login', async ({
    page,
    context,
  }) => {
    const login = new TrackerLoginPage(page);
    const cont = new AccountPage(page);
    await login.goto();
    await login.login(CONT_DEMO.email, CONT_DEMO.password);
    await expect(cont.email).toHaveText(CONT_DEMO.email);

    // localStorage rămâne, dar cookie-ul dispare
    await context.clearCookies();
    await cont.goto();

    await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
  });
});

test('fără localStorage, contul cere din nou login', async ({
  page,
}) => {
  const login = new TrackerLoginPage(page);
  const cont = new AccountPage(page);
  await login.goto();
  await login.login(CONT_DEMO.email, CONT_DEMO.password);
  await expect(cont.email).toHaveText(CONT_DEMO.email);

  // Cookie-ul rămâne, dar JSON-ul sesiunii dispare
  await page.evaluate(() => localStorage.removeItem('tt-session'));
  await cont.goto();

  await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
});

test('formularul gol primește eroarea după verificare', async ({
  page,
}) => {
  const login = new LoginCuVerificare(page);
  await login.goto();
  await login.submitButton.click();

  await expect(login.checkingButton).toBeDisabled();
  await expect(login.errorMessage).toHaveText('Email sau parolă greșită.');
  await expect(login.submitButton).toBeEnabled();
  await expect(page).toHaveURL(/login\.html$/);
});

test('un next străin este ignorat după login', async ({ page }) => {
  const login = new TrackerLoginPage(page);
  await page.goto('/login.html?next=//exemplu.ro');
  await login.login(CONT_DEMO.email, CONT_DEMO.password);

  await expect(page).toHaveURL(/cont\.html$/);
});

test('cu sesiune validă, login.html sare direct în cont', async ({
  page,
}) => {
  const login = new TrackerLoginPage(page);
  const cont = new AccountPage(page);
  await login.goto();
  await login.login(CONT_DEMO.email, CONT_DEMO.password);
  await expect(page).toHaveURL(/cont\.html$/);

  await login.goto();

  await expect(page).toHaveURL(/cont\.html$/);
  await expect(cont.heading).toBeVisible();
  await expect(login.emailInput).toBeHidden();
});

test('un token diferit în cookie invalidează sesiunea', async ({
  page,
  context,
}) => {
  const login = new TrackerLoginPage(page);
  const cont = new AccountPage(page);
  await login.goto();
  await login.login(CONT_DEMO.email, CONT_DEMO.password);
  await expect(cont.email).toHaveText(CONT_DEMO.email);

  // localStorage rămâne; cookie-ul primește alt token
  await context.clearCookies();
  await context.addCookies([
    { name: 'tt_session', value: 'tt-fals', url: page.url() },
  ]);
  await cont.goto();

  await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
});
