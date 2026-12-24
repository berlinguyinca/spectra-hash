const { test, expect } = require('@playwright/test');

const baseUrl = process.env.SPLASH_BASE_URL || 'http://localhost:10000';

test('displays the SPLASH for a reference spectrum', async ({ page }) => {
    await page.goto(baseUrl);
    await page.locator('#data').fill('100:1 101:2 102:3');
    await page.locator('button.btn-primary').click();
    await expect(page.locator('#response')).toHaveText('splash10-0udi-0900000000-f5bf6f6a4a1520a35d4f');
    await expect(page.locator('#response')).toBeVisible();
});

test('displays a formatting error for invalid input', async ({ page }) => {
    await page.goto(baseUrl);
    await page.locator('#data').fill('not a spectrum');
    await page.locator('button.btn-primary').click();
    await expect(page.locator('#response')).toContainText('Incorrect Format');
    await expect(page.locator('#response')).toBeVisible();
});