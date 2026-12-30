import { test, expect } from '@playwright/test';
import { TrackerLoginPage } from '../pages/TrackerLoginPage';
import { AccountPage } from '../pages/AccountPage';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
import { CONT_DEMO } from '../auth/cont-demo';
import { USER_FILE } from '../auth/fisiere';

// Toate testele din fișier pornesc din sesiunea salvată de setup.
// TrackerLoginPage și TaskTrackerPage: folosite din 3.3.
test.use({ storageState: USER_FILE });

test.describe('3.1 sesiunea salvată de proiectul setup', () => {
  test('contul se deschide direct din sesiune', async ({ page }) => {
    const cont = new AccountPage(page);
    await cont.goto();

    await expect(page).toHaveURL(/cont\.html$/);
    await expect(cont.heading).toBeVisible();
    await expect(cont.email).toHaveText(CONT_DEMO.email);
    await expect(cont.sessionCreated).toBeVisible();
  });
});

test('sesiunea salvată are cookie-ul tt_session', async ({ context }) => {
  const cookies = await context.cookies();
  const nume = cookies.map((cookie) => cookie.name);

  expect(nume).toContain('tt_session');
});

test.describe('3.3 teste care pornesc autentificate', () => {
  test('login.html cu sesiune te trimite în cont', async ({ page }) => {
    const login = new TrackerLoginPage(page);
    const cont = new AccountPage(page);
    await login.goto();

    // Sesiune validă: login.html face location.replace spre cont
    await expect(page).toHaveURL(/cont\.html$/);
    await expect(cont.email).toHaveText(CONT_DEMO.email);
    await expect(login.emailInput).toHaveCount(0);
  });

  test('deconectarea schimbă doar contextul testului', async ({
    page,
  }) => {
    const cont = new AccountPage(page);
    const login = new TrackerLoginPage(page);
    await cont.goto();
    await cont.logout();

    await expect(page).toHaveURL(/login\.html$/);
    await expect(login.heading).toBeVisible();
  });

  test('fiecare test pornește din nou autentificat', async ({ page }) => {
    // Indiferent ce test a rulat înainte sau în paralel
    const cont = new AccountPage(page);
    await cont.goto();

    await expect(cont.email).toHaveText(CONT_DEMO.email);
  });

  test('înapoi la Task Tracker păstrează sesiunea', async ({ page }) => {
    const cont = new AccountPage(page);
    const tracker = new TaskTrackerPage(page);
    await cont.goto();
    await cont.backLink.click();

    await expect(page).toHaveURL(/index\.html$/);
    await expect(tracker.rows).toHaveCount(5);

    // Sesiunea e tot în localStorage și în cookie: contul se deschide
    await cont.goto();
    await expect(cont.email).toHaveText(CONT_DEMO.email);
  });
});

test('după deconectare te autentifici din nou', async ({ page }) => {
  const cont = new AccountPage(page);
  const login = new TrackerLoginPage(page);
  await cont.goto();
  await cont.logout();
  await expect(page).toHaveURL(/login\.html$/);

  // Fără sesiune, pagina protejată cere login și păstrează next
  await cont.goto();
  await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);

  await login.login(CONT_DEMO.email, CONT_DEMO.password);
  await expect(page).toHaveURL(/cont\.html$/);
  await expect(cont.email).toHaveText(CONT_DEMO.email);
});
