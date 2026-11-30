# Backend Application Requirements — X·SHOP API Server

## 1. Application Information

| Field | Value |
| :--- | :--- |
| **Application Name** | `backend` (X·SHOP REST API Server) |
| **Responsibilities** | Authentication (customers and role-based admins), product catalog CRUD, image upload validation & streaming to Cloudinary, persistent cart & wishlist persistence, atomic coupon redemption, authoritative DB-priced checkout & gateway verification (COD, Stripe, Razorpay), expense ledger, and health endpoints |
| **Source Directory** | `backend/` |
| **Programming Language** | JavaScript (Node.js ES Modules — `"type": "module"`) |
| **Declared Version** | `1.0.0` (`backend/package.json`) |
| **Verified Git Base Revision** | `7d8f1ef7e4642be32e203c504cbaaf64c999aada` (with Phase 5 security, dependency, lint, and test hardening in workspace; stray files `backend/1` and `backend/dock` removed) |
| **Last Verification Date** | 2026-11-29 |

---

## 2. Runtime and Technology Requirements

### Verified Node Runtime
- **Verified Local Node.js Version:** `v20.20.2`
- **Verified Local npm Version:** `11.18.0`
- **Lockfile Format:** `package-lock.json` (`lockfileVersion: 3`, `271` lock entries)
- **Declared `engines` (`backend/package.json`):** `"node": "^20.19.0 || >=22.12.0"`, `"npm": ">=10.0.0"`

### Verified Dependencies (`backend/package-lock.json`)

| Package | Kind | Purpose | Declared Range | Resolved Version | License |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `express` | Production | HTTP web framework | `^4.19.2` | `4.22.3` | MIT |
| `mongoose` | Production | MongoDB ODM (bundles `mongodb@6.20.0`) | `^8.5.3` | `8.24.8` | MIT |
| `bcrypt` | Production | Password hashing (`allowScripts`: `bcrypt@6.0.0`) | `^6.0.0` | `6.0.0` | MIT |
| `jsonwebtoken` | Production | JWT signing/verification | `^9.0.2` | `9.0.2` | MIT |
| `helmet` | Production | HTTP security headers middleware | `^8.3.0` | `8.3.0` | MIT |
| `express-rate-limit` | Production | Auth & coupon endpoint rate limiting | `^8.7.5` | `8.7.5` | MIT |
| `cors` | Production | CORS policy middleware | `^2.8.5` | `2.8.5` | MIT |
| `dotenv` | Production | `.env` loader (`dotenv/config`) | `^16.4.5` | `16.4.5` | BSD-2-Clause |
| `cloudinary` | Production | Cloudinary upload SDK v2 | `^2.4.0` | `2.10.0` | MIT |
| `multer` | Production | Memory-buffered multipart image middleware | `^1.4.5-lts.1` | `1.4.5-lts.1` | MIT |
| `razorpay` | Production | Razorpay gateway SDK (lazy-initialized) | `^2.9.4` | `2.9.5` | MIT |
| `stripe` | Production | Stripe gateway SDK (lazy-initialized) | `^16.8.0` | `16.12.0` | MIT |
| `validator` | Production | String & email format validation | `^13.12.0` | `13.15.35` | MIT |
| `nodemon` | Dev-only | Dev auto-reloader | `^3.1.11` | `3.1.11` | MIT |
| `eslint` | Dev-only | Static JavaScript linter | `^9.39.5` | `9.39.5` | MIT |
| `@eslint/js` | Dev-only | ESLint flat recommended preset | `^9.39.5` | `9.39.5` | MIT |

- **Native / OS Prerequisites:** `bcrypt@6.0.0` uses `node-gyp-build` (approved via `allowScripts`); uses prebuilt native addons where available or compiles via Python + C/C++ build tools cleanly on Node 20/22.
- **Vulnerability Status:** **`0` vulnerabilities** in both `npm audit` and `npm audit --omit=dev`. (Previously unused `mongodb` driver removed; `tar <=7.5.20` CVE chain eliminated via `bcrypt@6.0.0`; `nodemon` moved to `devDependencies`.)

---

## 3. Installation and Build

- **Working Directory:** `backend/`
- **Production Dependency Install Command:** `npm ci --omit=dev`
- **Full Development Install Command:** `npm ci`
- **Build Command:** **None required** (pure ESM Node runtime).
- **Development Command:** `npm run server` (`nodemon server.js`)
- **Production Start Command:** `npm start` (`node server.js`)
- **Lint Command:** `npm run lint` (`eslint . --max-warnings 0`)
- **Test Command:** `npm test` (`node --test`)
- **Application Entry Point:** `backend/server.js` (factory app exported cleanly from `backend/app.js`)
- **Environment Template:** `backend/.env.example`

---

## 4. Application Startup & Shutdown Behaviour

- **Startup Sequence (`backend/server.js`):**
  1. Loads `dotenv/config` and creates Express app via `createApp()` (`backend/app.js`).
  2. Validates required startup variables (`MONGODB_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`); exits (`1`) with explicit missing variable names (never logging secrets) if absent.
  3. Awaits `connectDB()` (`dbName: 'xshop'`) and `connectCloudinary()`, then binds HTTP listener on `0.0.0.0:${PORT || 4000}`.
  4. **Gateway Lazy Initialization:** `Stripe` and `Razorpay` clients instantiate lazily only inside their checkout/verification handlers, preventing boot crashes if an optional payment provider is unconfigured (`503` returned cleanly on unconfigured gateway endpoints).
- **Expected Startup Logs (stdout):** `DB Connected`, `Server started on PORT: <port>`.
- **Graceful Shutdown (`SIGTERM` / `SIGINT`):** Stops accepting new HTTP connections via `httpServer.close()`, closes `mongoose.connection.close()`, and exits cleanly (`0`), guarded by a `10s` force-exit timeout.

---

## 5. Application Port and Networking

- **Listening Port:** `process.env.PORT` (`4000` default).
- **Network Binding:** `'0.0.0.0'`.
- **Protocol & TLS:** Plain HTTP (`http.Server`); TLS termination expected upstream outside Node.
- **API Base Path:** `/api/*`, plus root `/` and `/healthz`, `/readyz`.
- **CORS Behavior:** Explicit comma-separated `FRONTEND_URL` allowlist when set; when `FRONTEND_URL` is omitted, permits matching same-host requests (`Origin` host equals `Host` / `X-Forwarded-Host`), same-hostname cross-port origins (e.g. standalone Docker `:8000` / `:8001` or VM IP -> `:4000`), and loopback (`localhost` / `127.0.0.1`) across `development` and `production`—blocking untrusted third-party cross-site origins without requiring `FRONTEND_URL` in container secrets.

---

## 6. Environment Variables

See sanitized [`backend/.env.example`](./.env.example).

| Variable | Purpose | Required | Sensitive | Phase | Safe Placeholder | Default | Missing Behavior |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `PORT` | HTTP server listen port | Optional | Non-sensitive | Runtime | `4000` | `4000` | Defaults to `4000` |
| `FRONTEND_URL` | Comma-separated allowed CORS & Stripe redirect origins | Optional | Non-sensitive | Runtime | `https://shop.example.com` | Unset | Permits same-host, same-hostname cross-port, & loopback |
| `MONGODB_URI` | MongoDB connection URI (`dbName: 'xshop'`) | Required | **Sensitive** | Runtime | `mongodb+srv://<user>:<password>@cluster.example.net/?appName=xshop` | None | Boot fails (`exit 1`) |
| `JWT_SECRET` | HMAC secret for signing/verifying JWTs | Required | **Sensitive** | Runtime | `<random-256-bit-secret>` | None | Boot fails (`exit 1`) |
| `ADMIN_EMAIL` | Primary Admin sign-in email | Required | Operational | Runtime | `admin@xshop.com` | None | Boot fails (`exit 1`) |
| `ADMIN_PASSWORD` | Primary Admin sign-in password | Required | **Sensitive** | Runtime | `<strong-admin-password>` | None | Boot fails (`exit 1`) |
| `CLOUDINARY_NAME` | Cloudinary cloud name | Optional unless uploading products | Operational | Runtime | `example-cloud` | None | `addProduct` upload fails (`500`) |
| `CLOUDINARY_API_KEY` | Cloudinary API key | Optional unless uploading products | **Sensitive** | Runtime | `<cloudinary-api-key>` | None | `addProduct` upload fails (`500`) |
| `CLOUDINARY_SECRET_KEY` | Cloudinary API secret | Optional unless uploading products | **Sensitive** | Runtime | `<cloudinary-secret-key>` | None | `addProduct` upload fails (`500`) |
| `STRIPE_SECRET_KEY` | Stripe server API secret | Optional unless Stripe enabled | **Sensitive** | Runtime | `sk_test_placeholder` | None | `/stripe` & `/verifyStripe` return `503` cleanly |
| `RAZORPAY_KEY_ID` | Razorpay key ID | Optional unless Razorpay enabled | Operational | Runtime | `rzp_test_placeholder` | None | `/razorpay` & `/verifyRazorpay` return `503` cleanly |
| `RAZORPAY_KEY_SECRET` | Razorpay key secret (order API + HMAC verify) | Optional unless Razorpay enabled | **Sensitive** | Runtime | `<razorpay-secret>` | None | `/razorpay` & `/verifyRazorpay` return `503` cleanly |

---

## 7. Database Requirements

- **Engine:** MongoDB (`xshop` database) via `mongoose@8.24.8` (`mongodb@6.20.0`).
- **Updated Schemas:**
  - `userSchema`: includes `wishlist: { type: [String], default: [] }` for persistent wishlists, plus normalized lowercase unique `email`.
  - `orderSchema`: stores `deliveryFee`, `discountAmount`, `couponCode`, `stripeSessionId`, `razorpayOrderId`, and compound indexes `{ userId: 1, date: -1 }` and `{ date: -1 }`.
  - `productSchema`: indexes `{ category: 1, subCategory: 1 }` and `{ date: -1 }`.
  - `expenseSchema`: index `{ date: -1 }`.

---

## 8. External Integrations & Gateway Verification

- **Stripe:** Authoritative product pricing + server-computed checkout amounts -> creates Checkout session with `metadata: { orderId, userId }`, safe redirect origin validation, and `verifyStripe` retrieving the Stripe Checkout session (`payment_status === 'paid'`, matching amount, strict `order.userId` ownership) before setting `payment: true`.
- **Razorpay:** Authoritative DB pricing -> awaits order creation cleanly -> `verifyRazorpay` verifies HMAC-SHA256 signature (`razorpay_order_id|razorpay_payment_id` with `timingSafeEqual`), ownership match, and fetched paid amount before marking paid.
- **Unverified UPI:** Direct `/api/order/place` accepts COD only (`400` returned if non-COD online method submitted without gateway checkout).

---

## 9. Storage Requirements

- **`multer.memoryStorage()` (`middleware/multer.js`):** Buffers uploaded product images in RAM up to `5 MB` per file / `4` files max with MIME filtering (`jpeg`, `png`, `webp`, `avif`), then streams via `cloudinary.uploader.upload_stream`—consuming **zero local temporary disk space** across single or multi-replica deployments.

---

## 10. Health Checks, Logging, Lifecycle & Scaling

- **Health Endpoints:** `GET /` (`200`), `GET /healthz` (`200 {"status":"ok"}`), `GET /readyz` (`200`/`503`), `GET /api/admin/health` (`adminAuth`, returns database online/ping state and auth status without exposing Node version, RSS memory, server uptime, DB internal name, or admin email). *Cloudinary/gateway outbound health probes remain unimplemented.*
- **Logging:** Unstructured stdout/stderr startup & error logs (`console.log`/`console.error`); API responses return sanitized client error text with semantic HTTP codes (`400`, `401`, `403`, `404`, `409`, `429`, `500`, `503`).
- **Multi-Instance Scaling:** Atomic conditional `$inc` coupon redemption eliminates concurrency over-redemption races; memory uploads eliminate disk leaks; rate-limit counters (`express-rate-limit` default `MemoryStore`) are per-instance unless paired with external shared store/proxy rate limits. Live CPU/memory consumption under production traffic is **Not measured**.

---

## 11. Verification

Final post-Phase-5 checks (2026-11-29):
1. `cd backend && npm ls --all`: **Passed** (`0` tree errors).
2. `cd backend && npm audit` & `npm audit --omit=dev`: **`0` vulnerabilities**.
3. `cd backend && npm run lint`: **Passed** (`0` errors, `0` warnings under ESLint `9.39.5`).
4. `cd backend && npm test`: **`11/11` tests passed** (`node --test` security, auth, RBAC, DB pricing, IDOR, coupon auth, rate-limit, and health suite using mocked Mongoose models & ephemeral localhost HTTP server).
5. **Untested Scope:** Live database queries against MongoDB Atlas, live Cloudinary streaming uploads, live Stripe/Razorpay test webhooks/checkouts, and real SIGTERM draining under load remain **Not executed**.
