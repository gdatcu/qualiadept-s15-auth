import { test as baza, expect } from '../fixtures/auth';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
import { CONT_DEMO } from '../auth/cont-demo';
import { USER_FILE, STARE_GOALA } from '../auth/fisiere';

type FixtureFinala = {
  trackerAici: () => Promise<TaskTrackerPage>;
};

// TaskTrackerPage pe pagina curentă, fără navigare (vii prin backLink)
const test = baza.extend<FixtureFinala>({
  trackerAici: async ({ page }, use) => {
    const tracker = new TaskTrackerPage(page);
    // Pop-up-ul Chaos apare pe pagina principală la 2–6 s după încărcare
    await page.addLocatorHandler(tracker.promoDismiss, async (buton) => {
      await buton.click();
    });
    await use(async () => {
      await tracker.spinner.waitFor({ state: 'hidden' });
      return tracker;
    });
  },
});

test.use({ storageState: USER_FILE });

test.describe('Ex 7 – mare finală, utilizator autentificat', () => {
  test('Ex 7.1 – din cont la listă, două task-uri, deconectare', async ({
    cont,
    page,
    trackerAici,
  }) => {
    const primul = `Final A ${Date.now()}`;
    const alDoilea = `Final B ${Date.now()}`;

    await test.step('Pornesc autentificat în cont', async () => {
      await expect(cont.heading).toBeVisible();
      await expect(cont.email).toHaveText(CONT_DEMO.email);
      await expect(cont.sessionCreated).not.toBeEmpty();
    });

    const tracker = await test.step('Merg la listă', async () => {
      await cont.backLink.click();
      await expect(page).toHaveURL(/\/index\.html$/);
      return trackerAici();
    });

    await test.step('Adaug două task-uri', async () => {
      await expect(tracker.rows).toHaveCount(5);
      await tracker.addTask(primul, 'high');
      // Al doilea addTask abia după ce primul rând a apărut
      await expect(tracker.taskRow(primul)).toBeVisible();
      await tracker.addTask(alDoilea, 'low');
      await expect(tracker.taskRow(alDoilea)).toBeVisible();
      await expect(tracker.rows).toHaveCount(7);
    });

    await test.step('Mă deconectez din cont', async () => {
      await cont.goto();
      await expect(cont.email).toHaveText(CONT_DEMO.email);
      await cont.logout();
      await expect(page).toHaveURL(/\/login\.html$/);
    });

    await test.step('Fără sesiune, contul cere login', async () => {
      await cont.goto();
      await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
    });
  });

  test('Ex 7.2 – sesiunea din fișier rămâne după o deconectare', async ({
    cont,
  }) => {
    await expect(cont.heading).toBeVisible();
    await expect(cont.email).toHaveText(CONT_DEMO.email);
  });
});

test.describe('Ex 7 – vizitator', () => {
  test.use({ storageState: STARE_GOALA });

  test('Ex 7.3 – vizitatorul e trimis de la cont la login', async ({
    cont,
    page,
  }) => {
    await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
    await expect(cont.heading).toBeHidden();
  });
});
