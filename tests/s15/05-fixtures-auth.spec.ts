import { test, expect } from '../fixtures/auth';
import { AccountPage } from '../pages/AccountPage';
import { CONT_DEMO } from '../auth/cont-demo';
import { USER_FILE, STARE_GOALA } from '../auth/fisiere';

// Implicit, testele din fișier pornesc cu sesiunea salvată de setup
test.use({ storageState: USER_FILE });

test('contul se deschide direct cu sesiunea salvată', async ({
  cont,
}) => {
  await expect(cont.page).toHaveURL(/cont\.html$/);
  await expect(cont.heading).toBeVisible();
  await expect(cont.email).toHaveText(CONT_DEMO.email);
});

test('login.html te trimite în cont când ai deja sesiune', async ({
  loginPage,
}) => {
  await expect(loginPage.page).toHaveURL(/cont\.html$/);
  await expect(loginPage.emailInput).toBeHidden();
});

// Ordinea e explicită: contDupaTracker depinde de tracker
const testCuOrdine = test.extend<{ contDupaTracker: AccountPage }>({
  contDupaTracker: async ({ tracker }, use) => {
    const cont = new AccountPage(tracker.page);
    await cont.goto();
    await use(cont);
  },
});

testCuOrdine('pagina principală, apoi contul, pe aceeași pagină', async ({
  tracker,
  contDupaTracker,
}) => {
  await expect(contDupaTracker.email).toHaveText(CONT_DEMO.email);

  await contDupaTracker.backLink.click();
  await expect(tracker.page).toHaveURL(/index\.html$/);
  await expect(tracker.rows).toHaveCount(5);
});

test.describe('5.1 fără sesiune: formularul de login', () => {
  test.use({ storageState: STARE_GOALA });

  test('parola greșită afișează mesajul de eroare', async ({
    loginPage,
  }) => {
    await loginPage.login(CONT_DEMO.email, 'parola-gresita');

    await expect(loginPage.errorMessage).toHaveText(
      'Email sau parolă greșită.',
    );
    await expect(loginPage.page).toHaveURL(/login\.html$/);
    await expect(loginPage.submitButton).toBeEnabled();
  });

  test('login reușit duce în contul utilizatorului', async ({
    loginPage,
  }) => {
    await loginPage.login(CONT_DEMO.email, CONT_DEMO.password);

    const cont = new AccountPage(loginPage.page);
    await expect(loginPage.page).toHaveURL(/cont\.html$/);
    await expect(cont.email).toHaveText(CONT_DEMO.email);
  });
});

test.describe('5.1 exercițiu: emailul cu spații', () => {
  test.use({ storageState: STARE_GOALA });

  test('emailul cu spații în jur este acceptat', async ({ loginPage }) => {
    await loginPage.login(`  ${CONT_DEMO.email}  `, CONT_DEMO.password);

    const cont = new AccountPage(loginPage.page);
    await expect(loginPage.page).toHaveURL(/cont\.html$/);
    await expect(cont.email).toHaveText(CONT_DEMO.email);
  });
});

test('deconectarea din cont duce la pagina de login', async ({
  cont,
}) => {
  await cont.logout();

  await expect(cont.page).toHaveURL(/login\.html$/);
  await expect(cont.heading).toBeHidden();
});
