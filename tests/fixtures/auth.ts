import type { Page } from '@playwright/test';
import { test as baza, expect } from './tracker';
import { TrackerLoginPage } from '../pages/TrackerLoginPage';
import { AccountPage } from '../pages/AccountPage';
import { STARE_GOALA } from '../auth/fisiere';

type AuthFixtures = {
  loginPage: TrackerLoginPage;
  cont: AccountPage;
  vizitator: Page;
};

export const test = baza.extend<AuthFixtures>({
  // Pentru teste FĂRĂ sesiune: cu sesiune, login.html te trimite în cont
  loginPage: async ({ page }, use) => {
    const login = new TrackerLoginPage(page);
    await login.goto();
    await use(login);
  },

  // Pentru teste CU sesiune (storageState din proiect sau din test.use)
  cont: async ({ page }, use) => {
    const cont = new AccountPage(page);
    await cont.goto();
    await use(cont);
  },

  // Un al doilea utilizator, fără sesiune, în același test
  vizitator: async ({ browser, baseURL }, use) => {
    const context = await browser.newContext({
      baseURL,
      storageState: STARE_GOALA,
    });
    const page = await context.newPage();
    await use(page);
    await context.close();
  },
});

export { expect };
