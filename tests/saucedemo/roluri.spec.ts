import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/saucedemo/LoginPage';
import { InventoryPage } from '../pages/saucedemo/InventoryPage';
import { SAUCE_PROBLEM_FILE, STARE_GOALA } from '../auth/fisiere';

test.describe('SauceDemo – rolul problem_user', () => {
  test.use({ storageState: SAUCE_PROBLEM_FILE });

  test('problem_user intră direct în inventar', async ({ page }) => {
    const inventar = new InventoryPage(page);
    await page.goto('/inventory.html');

    await expect(inventar.firstItem).toBeVisible();
    await expect(inventar.product('Sauce Labs Backpack')).toBeVisible();
  });

  test('cookie-ul de sesiune poartă numele problem_user', async ({
    page,
    context,
  }) => {
    const inventar = new InventoryPage(page);
    await page.goto('/inventory.html');
    await expect(inventar.firstItem).toBeVisible();

    // Numele cookie-ului nu ne interesează; valoarea: verifică la rulare
    const cookies = await context.cookies();
    const valori = cookies.map((c) => c.value);
    expect(valori).toContain('problem_user');
  });
});

test.describe('SauceDemo – fără sesiune', () => {
  test.use({ storageState: STARE_GOALA });

  test('inventarul fără sesiune te lasă pe pagina de login', async ({
    page,
  }) => {
    const login = new LoginPage(page);
    const inventar = new InventoryPage(page);
    await page.goto('/inventory.html');

    // Comportamentul exact (redirect sau mesaj): verifică la rulare
    await expect(login.loginButton).toBeVisible();
    await expect(inventar.items).toHaveCount(0);
  });

  test('locked_out_user nu poate intra nici cu parola corectă', async ({
    page,
  }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.submit('locked_out_user');

    await expect(login.errorMessage).toBeVisible();
    await expect(login.loginButton).toBeVisible();
  });
});
