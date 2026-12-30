import { test, expect } from '../fixtures/auth-worker';
import { CONT_DEMO } from '../auth/cont-demo';

// Fără test.use: storageState vine din workerStorageState
test.describe('5.3 o sesiune per worker', () => {
  for (const nr of [1, 2, 3, 4]) {
    test(`testul ${nr} pornește din sesiunea worker-ului`, async ({
      cont,
      workerStorageState,
    }) => {
      const id = test.info().parallelIndex;
      console.log(`Testul ${nr}: parallelIndex ${id}`);

      expect(workerStorageState).toContain(`worker-${id}.json`);
      await expect(cont.email).toHaveText(CONT_DEMO.email);
    });
  }
});

test('deconectarea nu strică sesiunea salvată a worker-ului', async ({
  cont,
}) => {
  await cont.logout();

  await expect(cont.page).toHaveURL(/login\.html$/);
  await expect(cont.heading).toBeHidden();
});
