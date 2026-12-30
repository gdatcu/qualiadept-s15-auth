import { test, expect } from '../fixtures/auth';
import { AccountPage } from '../pages/AccountPage';
import { CONT_DEMO } from '../auth/cont-demo';

test.describe('Suita A – navigare între listă și cont', () => {
  test('din cont, linkul Înapoi duce la lista de task-uri', async ({
    tracker,
  }) => {
    const cont = new AccountPage(tracker.page);
    await cont.goto();
    await expect(cont.email).toHaveText(CONT_DEMO.email);

    await cont.backLink.click();
    await expect(tracker.page).toHaveURL(/index\.html$/);
    await expect(tracker.rows).toHaveCount(5);
  });

  test('sesiunea rămâne validă după întoarcerea din cont', async ({
    tracker,
  }) => {
    const cont = new AccountPage(tracker.page);
    await cont.goto();
    await cont.backLink.click();
    await expect(tracker.rows).toHaveCount(5);

    await cont.goto();
    await expect(cont.page).toHaveURL(/cont\.html$/);
    await expect(cont.email).toHaveText(CONT_DEMO.email);
  });

  test('reîncărcarea contului păstrează utilizatorul', async ({
    cont,
  }) => {
    await cont.page.reload();

    await expect(cont.page).toHaveURL(/cont\.html$/);
    await expect(cont.email).toHaveText(CONT_DEMO.email);
  });
});
