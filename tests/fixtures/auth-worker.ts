import fs from 'node:fs';
import path from 'node:path';
import { test as baza, expect } from './auth';
import { TrackerLoginPage } from '../pages/TrackerLoginPage';
import { CONT_DEMO } from '../auth/cont-demo';

type AuthWorker = { workerStorageState: string };

export const test = baza.extend<{}, AuthWorker>({
  // Fiecare test din worker pornește din sesiunea worker-ului
  storageState: ({ workerStorageState }, use) => use(workerStorageState),

  workerStorageState: [
    async ({ browser }, use, workerInfo) => {
      const id = workerInfo.parallelIndex;
      const fisier = path.resolve(
        workerInfo.project.outputDir,
        `.auth/worker-${id}.json`,
      );

      if (fs.existsSync(fisier)) {
        await use(fisier);
        return;
      }

      // Login într-un context curat, fără sesiunea proiectului
      const page = await browser.newPage({
        storageState: undefined,
        baseURL: workerInfo.project.use.baseURL,
      });
      const login = new TrackerLoginPage(page);
      await login.goto();
      await login.login(CONT_DEMO.email, CONT_DEMO.password);
      await page.waitForURL(/cont\.html$/);
      await page.context().storageState({ path: fisier });
      await page.close();

      await use(fisier);
    },
    { scope: 'worker' },
  ],
});

export { expect };
