import { test, expect } from '../fixtures/auth';
import { CONT_DEMO } from '../auth/cont-demo';

test.describe('Suita A – sesiunea salvată de setup', () => {
  test('contul se deschide direct, fără formular de login', async ({
    cont,
  }) => {
    await expect(cont.page).toHaveURL(/cont\.html$/);
    await expect(cont.heading).toBeVisible();
    await expect(cont.email).toHaveText(CONT_DEMO.email);
  });

  test('contul afișează momentul creării sesiunii', async ({ cont }) => {
    // Formatul vine din toLocaleString('ro-RO'): verificăm doar cifrele
    await expect(cont.sessionCreated).toBeVisible();
    await expect(cont.sessionCreated).toHaveText(/\d/);
  });

  test('login.html te trimite în cont când sesiunea e validă', async ({
    loginPage,
  }) => {
    await expect(loginPage.page).toHaveURL(/cont\.html$/);
    await expect(loginPage.emailInput).toBeHidden();
  });
});
