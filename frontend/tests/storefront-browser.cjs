/* Optional integration suite: start the app against a disposable seeded DB.
 * See APPLICATION-VERIFICATION.md. Never run against a customer environment.
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

const app = process.env.XSHOP_TEST_STORE || 'http://127.0.0.1:5173';
const admin = process.env.XSHOP_TEST_ADMIN || 'http://127.0.0.1:5174';
const api = process.env.XSHOP_TEST_API || 'http://127.0.0.1:4000';
const beforeStore = process.env.XSHOP_TEST_BEFORE_STORE;
const beforeAdmin = process.env.XSHOP_TEST_BEFORE_ADMIN;
const preview = process.env.XSHOP_SCREENSHOTS;
const password = process.env.XSHOP_FIXTURE_PASSWORD;
assert.ok(password, 'Use the password chosen for the disposable fixtures');
const widths = [360, 390, 768, 1024, 1440];

for (const origin of [app, admin, api, beforeStore, beforeAdmin].filter(Boolean)) {
  const url = new URL(origin);
  assert.equal(url.hostname, '127.0.0.1', 'Refusing non-loopback fixture target');
}

const noOverflow = async (page, label) => {
  const v = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    content: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
  }));
  assert.ok(v.content <= v.width + 1, `${label}: page overflows (${v.content} > ${v.width})`);
};

const useFixtureImages = async (context) => {
  await context.route('**/fixture-product-*.webp', (route) => {
    const dept = new URL(route.request().url()).pathname.match(/fixture-product-(women|men|kids)\.webp$/)?.[1];
    if (!dept) return route.abort();
    return route.fulfill({ path: path.resolve(__dirname, `../src/assets/editorial/${dept}.webp`), contentType:'image/webp' });
  });
  // Capture repeatably without fetching remote font or analytics resources.
  await context.route(/^https:\/\//, (route) => route.abort());
  await context.route(/\/(@vite\/client|__vite_ping)(?:\?|$)/, (route) => route.continue());
};
const screenshot = async (page, file) => {
  if (!preview) return;
  await page.screenshot({ path: path.join(preview, file), animations:'disabled', fullPage:file.startsWith('Checkout-') });
};
const signInAdmin = async (page, origin, email='admin@example.test') => {
  await page.goto(origin);
  await page.locator('#admin-login-email').fill(email);
  await page.locator('#admin-login-password').fill(password);
  await page.locator('button[type=submit]').click();
  await page.waitForFunction(() => Boolean(localStorage.getItem('adminToken')));
  await page.getByText('Operations Overview', { exact:true }).first().waitFor();
  await page.getByText('₹1,010', {exact:true}).first().waitFor();
};

(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath:process.env.CHROMIUM_PATH } : {});
  const context = await browser.newContext({ viewport:{width:1440,height:950}, reducedMotion:'reduce' });
  await useFixtureImages(context);
  const page = await context.newPage();
  page.setDefaultTimeout(8500);
  const errors = [];
  const failedApi = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (r) => {
    if (r.url().includes('/api/') && r.status() >= 400) failedApi.push([new URL(r.url()).pathname, r.status()]);
  });
  try {
    if (beforeStore) {
      await page.goto(beforeStore);
      await page.getByRole('heading', {name:'Architectural Essentials'}).waitFor();
      await screenshot(page, 'Storefront-before-1440.png');
      await page.setViewportSize({width:390,height:844});
      await screenshot(page, 'Storefront-before-390.png');
      await page.setViewportSize({width:1440,height:950});
    }
    if (beforeAdmin) {
      await signInAdmin(page, beforeAdmin);
      await screenshot(page, 'Admin-before-1440.png');
    }

    // Verify real navigation and images at the requested responsive widths.
    for (const width of widths) {
      await page.setViewportSize({width,height:width<600?844:950});
      for (const route of ['/', '/collection', '/search', '/about', '/contact', '/cart', '/login', '/shipping', '/privacy', '/terms', '/not-a-page']) {
        await page.goto(app + route);
        await page.getByRole('heading', {level:1}).first().waitFor();
        await noOverflow(page, `${route} @ ${width}`);
        assert.doesNotMatch((await page.locator('body').innerText()).replaceAll('©',''), /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u20E3→↗✕⌘]/u);
        if (route === '/') {
          const hero = page.locator('.campaign-picture img');
          await hero.evaluate(img => img.decode());
          const asset = await hero.evaluate(img => img.currentSrc);
          assert.ok(asset.endsWith(width <= 700 ? 'hero-campaign-mobile.webp' : 'hero-campaign.webp'));
          const departments = page.locator('.department-image img');
          assert.equal(await departments.count(), 3);
          for (const img of await departments.all()) {
            await img.scrollIntoViewIfNeeded();
            assert.ok(await img.evaluate(async el => { await el.decode(); return el.naturalWidth > 0 && !!el.alt; }));
          }
          if (width === 1440 && preview) await page.locator('.store-departments').screenshot({ path:path.join(preview, 'Storefront-categories-after-1440.png'), animations:'disabled' });
          await page.evaluate(() => window.scrollTo(0,0));
          if (width === 390 || width === 1440) await screenshot(page, `Storefront-after-${width}.png`);
        }
      }
    }

    await page.goto(app + '/');
    if (process.env.XSHOP_AXE_PATH) {
      await page.addScriptTag({ path:process.env.XSHOP_AXE_PATH });
      const report = await page.evaluate(() => window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}}));
      console.log('Storefront homepage accessibility:', JSON.stringify(report.violations.map(v => [v.id,v.impact,v.nodes.map(n=>n.target)])));
      assert.ok(!report.violations.some(v => ['critical','serious'].includes(v.impact)), 'Serious accessibility issue');
    }

    const catalog = await (await fetch(api + '/api/product/list')).json();
    const item = catalog.products.find(p=>p.name==='Fixture Women Topwear');
    assert.ok(item);
    await page.goto(app + '/collection?category=Women');
    await page.getByText('Fixture Women Topwear', {exact:true}).first().waitFor();
    assert.equal(await page.getByText('Fixture Men Topwear',{exact:true}).count(),0);
    await page.goto(app + '/product/' + item._id);
    await page.getByRole('button',{name:'M',exact:true}).click();
    await page.getByRole('button',{name:'Add to Bag',exact:true}).click();
    await page.getByRole('button',{name:'View Full Bag'}).click();
    await page.getByRole('button',{name:'Proceed to Checkout'}).click();
    await page.waitForURL('**/login');
    await page.locator('#auth-email').fill('shopper@example.test');
    await page.locator('#auth-password').fill(password);
    await page.locator('form button[type=submit]').click();
    await page.waitForURL('**/place-order');
    await page.waitForFunction(() => Boolean(localStorage.getItem('token')));
    await page.getByRole('button',{name:/Second Street/}).click();
    await page.getByRole('button',{name:/Second Street/,pressed:true}).waitFor();
    await page.locator('#checkout-coupon').fill('FIXTURE10');
    await page.getByRole('button',{name:'Apply',exact:true}).click();
    await page.getByText(/FIXTURE10 · Applied/).waitFor();
    await page.getByRole('button',{name:'Demo payment (no charge)'}).click();
    await page.getByText(/No money will be charged/).waitFor();
    await page.setViewportSize({width:390,height:844});
    await noOverflow(page,'checkout @390');
    await screenshot(page,'Checkout-after-390.png');
    await page.getByRole('button',{name:'Place demo order'}).click();
    await page.getByRole('heading',{name:'Demo order created'}).waitFor();
    await page.getByRole('button',{name:'View Order Status'}).click();
    await page.getByText('Demo · No charge',{exact:true}).waitFor();

    await page.setViewportSize({width:1440,height:950});
    await signInAdmin(page,admin);
    await screenshot(page,'Admin-after-1440.png');
    await page.setViewportSize({width:390,height:844});
    await noOverflow(page,'admin dashboard @390');
    await screenshot(page,'Admin-after-390.png');
    const adminToken = await page.evaluate(()=>localStorage.getItem('adminToken'));
    const orderResponse = await (await fetch(api+'/api/order/list',{method:'POST',headers:{'Content-Type':'application/json',token:adminToken},body:'{}'})).json();
    const demo = orderResponse.orders.filter(o=>o.paymentMethod==='Demo');
    assert.equal(demo.length,1);
    assert.equal(demo[0].payment,false);
    assert.equal(demo[0].paymentSimulation,'succeeded');
    assert.equal(demo[0].address.street,'Second Street');
    assert.equal(demo[0].amount, 910);
    assert.equal(demo[0].checkoutFingerprint, undefined);
    assert.deepEqual(errors, []);
    assert.deepEqual(failedApi, []);
    console.log('PASS 55 storefront route/viewport checks, responsive imagery, category, guest bag carried through login, second address, coupon, demo order with persisted no-charge state, and admin login.');
  } catch (error) {
    console.error('Page at failure:', page.url(), (await page.locator('body').innerText().catch(() => '')).slice(0, 650), { errors, failedApi });
    await screenshot(page, 'Failure-diagnostic.png').catch(() => {});
    throw error;
  } finally { await browser.close(); }
})().catch((err) => { console.error(err); process.exitCode=1; });
