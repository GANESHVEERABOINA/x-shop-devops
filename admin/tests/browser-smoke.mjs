/* Run against npm run dev or a local production preview, never a live deployment.
   XS_ADMIN_URL, CHROMIUM_PATH and PLAYWRIGHT_MODULE can point at an external browser install. */
import assert from 'node:assert/strict';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');

const startUrl = new URL(process.env.XS_ADMIN_URL || 'http://127.0.0.1:5174/');
assert.ok(['127.0.0.1', 'localhost'].includes(startUrl.hostname), 'Run only against a local app');
const routes = new Map([
  ['', 'Store Performance'], ['orders', 'Orders'], ['list', 'Products Catalog'], ['add', 'Add Product'],
  ['analytics', 'Analytics & Reports'], ['finances', 'Finances & Expenses'],
  ['discounts', 'Discounts & Promo Codes'], ['team', 'Team & Roles'],
]);
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const now = Date.now();
const product = { _id: 'a'.repeat(24), name: 'Linen Jacket', description: 'Test catalog item', price: 450, image: [], category: 'Men', subCategory: 'Topwear', sizes: ['M'] };
function order(id, extra) {
  return { _id: id.repeat(24), address: { firstName: 'Example', lastName: 'Buyer', city: 'Pune' }, date: now,
    items: [{ ...product, quantity: 1, size: 'M' }], status: 'Order Placed', amount: 460, payment: false, ...extra };
}
const orders = [order('b', { paymentMethod: 'COD' }), order('d', { paymentMethod: 'Demo', paymentSimulation: 'succeeded', amount: 993344, date: now - 5000 })];
const coupon = { _id: 'c'.repeat(24), code: 'SAVE10', discountType: 'percent', discountValue: 10, limit: 10, used: 1, active: true };
const expense = { _id: 'e'.repeat(24), category: 'Hosting', amount: 100, note: 'Fixture expense', date: now };
const screenshots = process.env.XS_ADMIN_SCREENSHOTS;
const apiMutations = [];
const errors = [];
const noDecorativeGlyphs = async (page) => {
  assert.doesNotMatch((await page.locator('body').innerText()).replaceAll('©',''), /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u20E3→↗✕⌘]/u);
};
async function setup(role, width, token = true) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  if (token) await page.addInitScript(() => localStorage.setItem('adminToken', 'fixture-token'));
  const admin = { _id: 'f'.repeat(24), name: 'Fixture Admin', email: 'admin@example.test', role, isPrimary: role === 'Primary Admin' };
  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    let payload = { success: true };
    switch (path) {
      case '/api/user/admin': payload = { success: true, token: 'fixture-token' }; break;
      case '/api/product/list': payload.products = [product]; break;
      case '/api/admin/me': payload.admin = admin; break;
      case '/api/order/list': payload.orders = orders; break;
      case '/api/admin/health': payload.database = { online: true, pingMs: 5 }; break;
      case '/api/admin/expenses/list': payload.expenses = [expense]; break;
      case '/api/coupon/list': payload.coupons = [coupon]; break;
      case '/api/admin/list': payload = { success: true, admins: [admin], currentAdmin: admin }; break;
      case '/api/order/status': {
        const body = route.request().postDataJSON();
        apiMutations.push(body);
        const target = orders.find((item) => item._id === body.orderId);
        assert.equal(role, 'Primary Admin');
        assert.ok(target && target.paymentMethod !== 'Demo');
        target.status = body.status;
        break;
      }
      default: return route.fulfill({ status: 404, json: { success: false } });
    }
    return route.fulfill({ json: payload });
  });
  return page;
}

try {
  for (const width of [360, 390, 768, 1024, 1440]) {
    const page = await setup('Primary Admin', width);
    for (const [path, heading] of routes) {
      await page.goto(new URL(path, startUrl).href);
      await page.getByRole('heading', { level: 2, name: heading, exact: true }).waitFor();
      await noDecorativeGlyphs(page);
      const sizes = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
      assert.ok(sizes[0] <= sizes[1] + 1, `Horizontal page overflow at ${width}px on /${path}: ${sizes}`);
      if (path === '' && [390, 1440].includes(width) && screenshots) {
        await page.getByText('₹460', { exact: true }).first().waitFor();
        await page.screenshot({ path: `${screenshots}/admin-${width}.png`, fullPage: true });
      }
    }
    await page.close();
  }

  const page = await setup('Primary Admin', 390, false);
  await page.goto(startUrl.href);
  await page.getByRole('heading', { name: 'Sign in to Admin Console' }).waitFor();
  if (screenshots) await page.screenshot({ path: `${screenshots}/admin-sign-in.png` });
  await page.getByLabel(/email address/i).fill('admin@example.test');
  await page.getByLabel(/^password$/i).fill('fixture-password');
  await page.getByRole('button', { name: /sign in/i }).click();
  await page.getByRole('heading', { level: 2, name: 'Store Performance' }).waitFor();
  assert.equal(await page.getByText('₹9,93,344', { exact: true }).count(), 0, 'Demo not in dashboard sales');
  await page.getByRole('button', { name: 'Order notifications' }).click();
  assert.ok(await page.locator('.admin-notification-panel').isVisible());
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await page.keyboard.press('Escape');
  const openNav = page.getByRole('button', { name: 'Open navigation menu' });
  await openNav.click();
  await page.getByRole('dialog', { name: 'Admin navigation' }).waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await openNav.evaluate((button) => document.activeElement === button), true);
  await openNav.click();
  await page.getByRole('link', { name: 'Orders' }).click();
  await page.getByText('Demo (Simulation only)', { exact: false }).waitFor();
  const demoStatus = page.locator('select[aria-label="Status for order XS-DDDDDD"]:visible');
  assert.equal(await demoStatus.isDisabled(), true);
  const realStatus = page.locator('select[aria-label="Status for order XS-BBBBBB"]:visible');
  await realStatus.selectOption('Packing');
  await page.waitForFunction(() => Array.from(document.querySelectorAll('[aria-label="Status for order XS-BBBBBB"]')).some((select) => !select.disabled && select.value === 'Packing'));
  assert.equal(apiMutations.length, 1);
  await page.getByRole('button', { name: 'Details', exact: true }).first().click();
  await page.getByRole('dialog', { name: 'Order details' }).waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await page.getByRole('dialog', { name: 'Order details' }).count(), 0);
  await page.getByLabel('Filter by payment method').selectOption('Demo');
  await page.getByText('1 matching order', { exact: true }).waitFor();
  await page.close();

  const viewer = await setup('Viewer', 1440);
  await viewer.goto(new URL('orders', startUrl).href);
  assert.equal(await viewer.locator('select[aria-label="Status for order XS-BBBBBB"]:visible').isDisabled(), true);
  await viewer.goto(new URL('finances', startUrl).href);
  assert.equal(await viewer.getByRole('button', { name: /log expense/i }).isDisabled(), true);
  await viewer.getByText('Cash Collected Less Expenses', { exact: true }).waitFor();
  assert.equal(await viewer.getByText('−₹100', { exact: true }).count() >= 1, true, 'Pending COD is not cash');
  await viewer.goto(new URL('discounts', startUrl).href);
  assert.equal(await viewer.getByRole('button', { name: /create coupon/i }).isDisabled(), true);
  await viewer.close();
  assert.deepEqual(errors, []);
  console.log('PASS: 40 route/viewport combinations; login, modal focus, order update, demo exclusion, viewer permissions.');
} finally {
  await browser.close();
}
