import { test, expect } from '../fixtures/auth';
import { AccountPage } from '../pages/AccountPage';
import { TrackerLoginPage } from '../pages/TrackerLoginPage';
import { CONT_DEMO } from '../auth/cont-demo';
import { USER_FILE, STARE_GOALA } from '../auth/fisiere';

// Fără sesiune, cont.html te trimite aici
const SPRE_LOGIN = /login\.html\?next=cont\.html$/;

// Utilizatorul (page, deci și cont) pornește din user.json
test.use({ storageState: USER_FILE });

test('utilizatorul vede contul, vizitatorul ajunge la login', async ({
  cont,
  vizitator,
}) => {
  await expect(cont.email).toHaveText(CONT_DEMO.email);

  const contVizitator = new AccountPage(vizitator);
  await contVizitator.goto();

  const loginVizitator = new TrackerLoginPage(vizitator);
  await expect(vizitator).toHaveURL(SPRE_LOGIN);
  await expect(loginVizitator.heading).toBeVisible();
});

test('două contexte create explicit, fiecare cu starea lui', async ({
  browser,
  baseURL,
}) => {
  // browser.newContext() nu moștenește use: baseURL și starea le dai tu
  const contextUtilizator = await browser.newContext({
    baseURL,
    storageState: USER_FILE,
  });
  const contextVizitator = await browser.newContext({
    baseURL,
    storageState: STARE_GOALA,
  });

  try {
    const utilizator = new AccountPage(await contextUtilizator.newPage());
    const vizitator = new AccountPage(await contextVizitator.newPage());

    await utilizator.goto();
    await vizitator.goto();

    await expect(utilizator.email).toHaveText(CONT_DEMO.email);
    await expect(vizitator.page).toHaveURL(SPRE_LOGIN);
  } finally {
    await contextUtilizator.close();
    await contextVizitator.close();
  }
});

test('deconectarea vizitatorului nu atinge utilizatorul', async ({
  cont,
  vizitator,
}) => {
  const login = new TrackerLoginPage(vizitator);
  await login.goto();
  await login.login(CONT_DEMO.email, CONT_DEMO.password);

  const contVizitator = new AccountPage(vizitator);
  await expect(vizitator).toHaveURL(/cont\.html$/);
  await expect(contVizitator.email).toHaveText(CONT_DEMO.email);

  await contVizitator.logout();
  await expect(vizitator).toHaveURL(/login\.html$/);

  await cont.goto();
  await expect(cont.email).toHaveText(CONT_DEMO.email);
});
