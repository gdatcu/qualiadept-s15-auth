import { test, expect } from '@playwright/test';
import { InventoryPage } from '../pages/saucedemo/InventoryPage';

test.describe('SauceDemo – inventar cu sesiunea standard_user', () => {
  let inventar: InventoryPage;

  test.beforeEach(async ({ page }) => {
    inventar = new InventoryPage(page);
    // Fără formular: sesiunea vine din SAUCE_STANDARD_FILE
    await page.goto('/inventory.html');
    await inventar.firstItem.waitFor();
  });

  test('inventarul se deschide direct cu sesiunea salvată', async () => {
    await expect(inventar.product('Sauce Labs Backpack')).toBeVisible();
    await expect(inventar.cartLink).toBeVisible();
  });

  test('produsul adăugat în coș își schimbă butonul', async () => {
    await inventar.addToCart('Sauce Labs Backpack');

    await expect(inventar.removeButton('Sauce Labs Backpack')).toBeVisible();
    await expect(inventar.cartBadge).toHaveText('1');
  });

  test('două produse în coș afișează insigna 2', async () => {
    await inventar.addToCart('Sauce Labs Backpack');
    await inventar.addToCart('Sauce Labs Bike Light');

    await expect(inventar.cartBadge).toHaveText('2');
  });

  test('sortarea după preț crescător începe cu 7.99', async () => {
    await inventar.sortBy('Price (low to high)');

    await expect(inventar.firstItem).toContainText('$7.99');
  });
});
