const { test, expect } = require('@playwright/test');

const baseUrl = process.env.SPLASH_BASE_URL || 'http://localhost:10000';
const REFERENCE = 'splash10-0udi-0900000000-f5bf6f6a4a1520a35d4f';

test.beforeEach(async ({ page }) => {
    await page.goto(baseUrl);
});

test('starts with the SPLASH and plot of the caffeine example', async ({ page }) => {
    await expect(page.locator('#response')).toHaveText('splash10-0002-0900000000-b112e4e059e1ecf98c5f');
    await expect(page.locator('#plot text')).toHaveText(['195.0815', '138.0641']);
});

for (const [name, spectrum] of [
    ['pairs with colons', '100:1 101:2 102:3'],
    ['semicolons', '100 1;101 2;102 3'],
    ['one peak per line', '100 1\n101 2\n102 3\n'],
    ['tabs and Windows line ends', '100\t1\r\n101\t2\r\n102\t3'],
    ['decimal and exponent intensities', '100:0.5 101:1.0 102:1.5e0']
]) {
    test(`reads ${name}`, async ({ page }) => {
        await page.locator('#data').fill(spectrum);
        await expect(page.locator('#response')).toHaveText(REFERENCE);
    });
}

test('names the peak it cannot read and shows no SPLASH', async ({ page }) => {
    await page.locator('#data').fill('100 1\nnot a spectrum');
    await expect(page.locator('#message')).toContainText('Peak 2 is not an m/z and an intensity');
    await expect(page.locator('#response')).toBeEmpty();
    await expect(page.locator('#data')).toHaveAttribute('aria-invalid', 'true');
});

test('compares with another SPLASH block by block', async ({ page }) => {
    await page.locator('#data').fill('100:1 101:2 102:3');
    await expect(page.locator('#response')).toHaveText(REFERENCE);
    await page.locator('#expected').fill(REFERENCE);
    await expect(page.locator('#comparison')).toHaveText('Identical.');
    await page.locator('#expected').fill('splash10-0udi-0900000000-00000000000000000000');
    await expect(page.locator('#comparison')).toHaveText('Different hash.');
    await expect(page.locator('#response .differs')).toHaveText('f5bf6f6a4a1520a35d4f');
});

test('reports a server failure', async ({ page }) => {
    await page.route('**/splash/it', (route) => route.abort());
    await page.locator('#data').fill('100:1');
    await expect(page.locator('#message')).toContainText('The server did not answer');
});

test('fits a phone and loads nothing from other hosts', async ({ page }) => {
    const hosts = new Set();
    page.on('request', (request) => hosts.add(new URL(request.url()).host));
    await page.setViewportSize({ width: 360, height: 740 });
    await page.reload();
    await expect(page.locator('#response')).not.toBeEmpty();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
    expect([...hosts]).toEqual([new URL(baseUrl).host]);
});
