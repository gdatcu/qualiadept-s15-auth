import { test, expect } from '@playwright/test';
import { TrackerLoginPage } from '../pages/TrackerLoginPage';
import { AccountPage } from '../pages/AccountPage';
import { CONT_DEMO } from '../auth/cont-demo';

// Punctul de plecare S15: fiecare test se autentifică singur.
// s15-exemple nu are storageState, deci fiecare test pornește
// dintr-un context gol, fără sesiune.
let cont: AccountPage;

test.beforeEach(async ({ page }) => {
  const login = new TrackerLoginPage(page);
  cont = new AccountPage(page);

  await login.goto();
  await login.login(CONT_DEMO.email, CONT_DEMO.password);
  // ~1,2 s de verificare, apoi redirecționarea spre cont.html
  await expect(page).toHaveURL(/cont\.html$/);
});

test('contul afișează emailul utilizatorului demo', async () => {
  await expect(cont.heading).toBeVisible();
  await expect(cont.email).toHaveText(CONT_DEMO.email);
});

test('contul afișează momentul creării sesiunii', async () => {
  await expect(cont.sessionCreated).not.toBeEmpty();
});

test('linkul Înapoi duce la pagina principală', async ({ page }) => {
  await expect(cont.backLink).toHaveAttribute('href', 'index.html');
  await cont.backLink.click();

  await expect(page).toHaveURL(/index\.html$/);
});

test('deconectarea te întoarce la autentificare', async ({ page }) => {
  await cont.logout();

  await expect(page).toHaveURL(/login\.html$/);
});

test('pagina contului are titlul corect', async ({ page }) => {
  await expect(page).toHaveTitle('Contul meu – QA Task Tracker');
});
