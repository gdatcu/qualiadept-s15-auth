import { test as setup, expect } from '@playwright/test';
import { LoginPage } from '../pages/saucedemo/LoginPage';
import { InventoryPage } from '../pages/saucedemo/InventoryPage';
import {
  SAUCE_STANDARD_FILE,
  SAUCE_PROBLEM_FILE,
} from '../auth/fisiere';

// Parola PUBLICĂ, afișată pe pagina de login SauceDemo
const PAROLA_SAUCE = 'secret_sauce';

setup('autentificare SauceDemo ca standard_user', async ({ page }) => {
  const login = new LoginPage(page);
  await login.goto();
  const inventar = await login.login('standard_user');

  // Salvăm abia după ce inventarul e pe ecran
  await expect(inventar.product('Sauce Labs Backpack')).toBeVisible();
  await page.context().storageState({ path: SAUCE_STANDARD_FILE });
});

setup('autentificare SauceDemo ca problem_user', async ({ page }) => {
  const login = new LoginPage(page);
  await login.goto();

  // SauceUser din S13 nu include problem_user: folosim câmpurile clasei
  await login.username.fill('problem_user');
  await login.password.fill(PAROLA_SAUCE);
  await login.loginButton.click();

  const inventar = new InventoryPage(page);
  await expect(inventar.firstItem).toBeVisible();
  await page.context().storageState({ path: SAUCE_PROBLEM_FILE });
});
