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
    ['decimal and exponent intensities', '100:0.5 101:1.0 102:1.5e0'],
    ['numbers without a leading or trailing digit', '100.:.5 101.:1. 102.:1.5']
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

test('never shows the previous SPLASH for a changed spectrum', async ({ page }) => {
    await expect(page.locator('#response')).not.toBeEmpty();
    await page.locator('#expected').fill(REFERENCE);
    await expect(page.locator('#comparison')).not.toBeEmpty();
    let answer;
    const held = new Promise((resolve) => { answer = resolve; });
    await page.route('**/splash/it', async (route) => { await held; await route.continue(); });
    await page.locator('#data').fill('100:1 101:2 102:3');
    expect(await page.locator('#response').textContent()).toBe('');
    await expect(page.locator('.answer .copy')).toBeHidden();
    await expect(page.locator('#comparison')).toBeEmpty();
    answer();
    await expect(page.locator('#comparison')).toHaveText('Identical.');
});

test('tells a rejected spectrum from an unreachable server', async ({ page }) => {
    await page.route('**/splash/it', (route) => route.fulfill({ status: 500 }));
    await page.locator('#data').fill('100:1');
    await expect(page.locator('#message')).toHaveText('The server could not compute a SPLASH for this spectrum (status 500).');
    await page.locator('#data').fill('100:1e999');
    await expect(page.locator('#message')).toContainText('Peak 1 is not an m/z and an intensity');
});

test('copies the SPLASH', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await expect(page.locator('#response')).not.toBeEmpty();
    await page.locator('.answer .copy').click();
    await expect(page.locator('.answer .copy')).toHaveText('Copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('splash10-0002-0900000000-b112e4e059e1ecf98c5f');
});

test('drops the error as soon as the spectrum can be read', async ({ page }) => {
    await page.locator('#data').fill('not a spectrum');
    await expect(page.locator('#message')).not.toBeEmpty();
    await page.route('**/splash/it', () => {});
    await page.locator('#data').fill('100:1');
    await expect(page.locator('#message')).toBeEmpty();
});

test('keeps the height of the plot when a phone is turned', async ({ page }) => {
    const height = () => page.locator('#plot').evaluate((plot) => plot.clientHeight);
    await page.setViewportSize({ width: 360, height: 700 });
    await expect(page.locator('#plot svg')).toBeVisible();
    const before = await height();
    await page.setViewportSize({ width: 700, height: 360 });
    await expect(page.locator('#plot svg')).toHaveAttribute('viewBox', new RegExp(`^0 0 [4-9]\\d\\d ${before}$`));
    expect(await height()).toBe(before);
});

test('redraws the plot when the text box is made taller', async ({ page }) => {
    await expect(page.locator('#plot svg')).toBeVisible();
    await page.locator('#data').evaluate((box) => { box.style.height = '500px'; });
    await expect.poll(() => page.locator('#plot').evaluate((plot) =>
        plot.clientHeight > 400 && plot.querySelector('svg').viewBox.baseVal.height === plot.clientHeight)).toBe(true);
});

for (const [name, spectrum, text] of [
    ['an empty text box', '', 'Paste a spectrum to get its SPLASH.'],
    ['a spectrum without any intensity', '100:0 101:0', 'At least one intensity must be above zero.']
]) {
    test(`asks for more with ${name}`, async ({ page }) => {
        await expect(page.locator('#response')).not.toBeEmpty();
        await page.locator('#data').fill(spectrum);
        await expect(page.locator('#message')).toHaveText(text);
        await expect(page.locator('#response')).toBeEmpty();
    });
}

test('says when the SPLASH to compare with is incomplete', async ({ page }) => {
    await expect(page.locator('#response')).not.toBeEmpty();
    await page.locator('#expected').fill('splash10-0002');
    await expect(page.locator('#comparison')).toHaveText('That is not a complete SPLASH.');
    await expect(page.locator('#response .differs')).toHaveCount(0);
});
