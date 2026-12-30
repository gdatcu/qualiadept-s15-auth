import { test, expect } from '@playwright/test';
import { TrackerLoginPage } from '../pages/TrackerLoginPage';
import { AccountPage } from '../pages/AccountPage';
import { CONT_DEMO } from '../auth/cont-demo';
import { STARE_GOALA } from '../auth/fisiere';

// Fișierul își alege singur starea: vizitator, fără sesiune.
// CONT_DEMO: folosit din 3.3.
test.use({ storageState: STARE_GOALA });

test.describe('3.2 vizitator fără sesiune', () => {
  test('cont.html trimite vizitatorul la login', async ({ page }) => {
    const cont = new AccountPage(page);
    const login = new TrackerLoginPage(page);
    await cont.goto();

    await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
    await expect(login.heading).toBeVisible();
    await expect(login.demoCredentials).toBeVisible();
  });
});

test('login din formular deschide contul', async ({ page }) => {
  const login = new TrackerLoginPage(page);
  const cont = new AccountPage(page);
  await login.goto();
  await login.login(CONT_DEMO.email, CONT_DEMO.password);

  // Sesiunea nouă există doar în contextul acestui test
  await expect(page).toHaveURL(/cont\.html$/);
  await expect(cont.email).toHaveText(CONT_DEMO.email);
});
