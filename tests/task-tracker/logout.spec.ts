import { test, expect } from '../fixtures/auth';
import { AccountPage } from '../pages/AccountPage';
import { CONT_DEMO } from '../auth/cont-demo';

// Fără sesiune, cont.html te trimite aici
const SPRE_LOGIN = /login\.html\?next=cont\.html$/;

test.describe('Suita A – deconectare și vizitator', () => {
  test('Deconectare duce pe login.html, fără parametrul next', async ({
    cont,
  }) => {
    await cont.logout();

    await expect(cont.page).toHaveURL(/login\.html$/);
    await expect(cont.heading).toBeHidden();
  });

  test('după deconectare, contul cere din nou autentificarea', async ({
    cont,
  }) => {
    await cont.logout();
    await expect(cont.page).toHaveURL(/login\.html$/);

    await cont.goto();
    await expect(cont.page).toHaveURL(SPRE_LOGIN);
  });

  test('vizitatorul ajunge la login, utilizatorul rămâne în cont', async ({
    cont,
    vizitator,
  }) => {
    const contVizitator = new AccountPage(vizitator);
    await contVizitator.goto();

    await expect(vizitator).toHaveURL(SPRE_LOGIN);
    await expect(contVizitator.heading).toBeHidden();
    await expect(cont.email).toHaveText(CONT_DEMO.email);
  });
});
