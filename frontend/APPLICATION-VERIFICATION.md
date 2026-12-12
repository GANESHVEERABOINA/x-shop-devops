# X·Shop application review

This application-only change keeps the existing React storefront, React admin and Express/Mongo architecture. Review image provenance in [IMAGE-CREDITS.md](./IMAGE-CREDITS.md).

## Repeat the checks

- From `frontend/` and `admin/`: run `npm ci`, `npm run lint`, `npm run build`, and `npm audit --omit=dev`.
- From `backend/`: run `npm ci`, `npm run lint`, `npm test`, and `npm audit --omit=dev`.
- Admin helper regression: `node --test admin/tests/operations.test.mjs` from the repository root.
- The optional admin browser suite uses fixture API responses. See `admin/tests/browser-smoke.mjs` for the commands.

### Disposable local database and browser integration

1. Use a new, empty, disposable MongoDB database listening on **127.0.0.1:27029**, not a shared database or a port forwarded to a remote host. The seed helper refuses other host/port/database combinations and an existing dataset.
2. In a development terminal set `NODE_ENV=development`, `MONGODB_URI=mongodb://127.0.0.1:27029/xshop` and `XSHOP_SEED_FIXTURE=1`. Select an isolated fixture password of at least 12 characters and set `XSHOP_FIXTURE_PASSWORD`. Run `node backend/dev/seed-verification.mjs`.
3. Start the backend with its existing `npm start` command on port 4000. Use a disposable `JWT_SECRET`, `ADMIN_EMAIL=admin@example.test`, and set `ADMIN_PASSWORD` to the same fixture password. Set `XSHOP_DEMO_PAYMENT=1` **only** for this explicitly opted-in development run. No Cloudinary, Stripe or Razorpay secrets are required for this smoke.
4. Start the storefront and admin with their existing `npm run dev` commands on ports 5173 and 5174. With Playwright available on the test runner's module path, run `node frontend/tests/storefront-browser.cjs` from the root in a terminal with the same `XSHOP_FIXTURE_PASSWORD`. Set `CHROMIUM_PATH` for an already installed Chromium. Optional: `XSHOP_AXE_PATH` points to the axe-core bundle, and `XSHOP_SCREENSHOTS` to an output folder. If you start pristine baseline storefront/admin on separate local ports, set `XSHOP_TEST_BEFORE_STORE` and `XSHOP_TEST_BEFORE_ADMIN` to capture matching before images. Use a freshly seeded DB for each complete run.

The browser suite uses the actual storefront, admin and persisted test checkout; its product imagery is supplied from local fixture images, not a commercial catalog. The independent admin route suite uses mocked responses and is not external-service integration. Neither suite is a payment authorization, full accessibility audit, disaster-recovery exercise, or production release approval.

## Remaining launch checks

- Validate Cloudinary product uploads and Stripe/Razorpay test-mode transactions with owner-controlled test credentials. No provider transaction or charge was attempted.
- The existing inventory model is binary availability by product and an allowed size list. It is not a reservation or per-size stock ledger.
- Confirm store contact details, shipping/returns policy and image provenance for pre-existing catalog assets before public launch.

## Changes and findings

| Area | Finding and root cause | Fix |
| --- | --- | --- |
| Storefront | The previous campaign, department cards and checkout shared little visual distinction; the search input's default flex minimum overflowed at 360 px. | Warm ivory and ink design palette, original campaign and department images, smaller responsive category cards, clearer address selection, shared colors and keyboard handling. Search can shrink on narrow screens. |
| Bag and sessions | Client-side optimistic updates could report success before savings, a login loaded the server bag over the guest bag, and server writes replaced the entire cart. | Confirm authenticated writes before reporting success, serialize this browser's updates, merge guest items through login, drop stale session responses, and update just the validated variant in MongoDB. |
| Payment and order state | Provider line-item rounding could disagree with the stored Stripe total. A post-order cart failure could report a failed COD order. Demo must never be confused with provider payment. | Allocate Stripe paise exactly, check Razorpay order/method/currency/paid amount, preserve successfully saved COD orders, and restrict demo to opt-in loopback development. Demo requests deduplicate in MongoDB, remain unpaid, do not consume promo capacity, and cannot enter fulfillment. |
| Admin | Operational controls could appear while the role was loading, dashboards needed to distinguish simulations, and CSV exports copied user-entered text as spreadsheet cells. | Fail-closed role controls, separate demo status with demo records excluded from business metrics, and CSV escaping/neutralization. Improve responsive navigation, layouts, dialogs and metric/health labels. |
| Dependencies | The old Mongoose release pulled an affected MongoDB driver. | Upgraded the application dependency with backend and real MongoDB smoke coverage. No infrastructure changes. |

The two hero compositions, three department images and atelier image total **333,390 bytes** as WebP, up from **204,236 bytes** for the replaced set. Only the responsive hero selected for the viewport is requested eagerly. Department/product imagery retains lazy loading; a hardcoded desktop preload no longer fetches the wrong hero on mobile. Storefront type uses system fonts without a remote-font request. These are asset/behavior checks, not a measured page-speed improvement.
