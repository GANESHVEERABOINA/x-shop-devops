# Frontend Application Requirements — X·SHOP Customer Storefront

## 1. Application Information

| Field | Value |
| :--- | :--- |
| **Application Name** | `frontend` (X·SHOP Customer Storefront) |
| **Purpose** | Public-facing e-commerce storefront for catalog browsing, search, wishlist, shopping bag, customer accounts, checkout, payments, and order tracking |
| **Source Directory** | `frontend/` |
| **Application Type** | Single-Page Application (SPA) compiled into static web assets |
| **Programming Language** | JavaScript (ES Modules, React JSX) |
| **Declared Version** | `0.0.0` (`frontend/package.json`) |
| **Verified Git Base Revision** | `7d8f1ef7e4642be32e203c504cbaaf64c999aada` (with finalized Phase 5 application improvements in workspace) |
| **Last Verification Date** | 2026-11-29 |

---

## 2. Technology and Runtime Requirements

### Verified Build Runtime
- **Verified Node.js Version:** `v20.20.2`
- **Verified npm Version:** `11.18.0`
- **Lockfile Format:** `package-lock.json` (`lockfileVersion: 3`, `350` packages)
- **Declared `engines` (`frontend/package.json`):** `"node": "^20.19.0 || >=22.12.0"`, `"npm": ">=10.0.0"`

### Client Runtime Dependencies vs. Build-Time Tools

| Package | Category | Declared Range (`package.json`) | Exact Installed Version (`package-lock.json`) | License |
| :--- | :--- | :--- | :--- | :--- |
| `react` | Client runtime (bundled) | `^18.3.1` | `18.3.1` | MIT |
| `react-dom` | Client runtime (bundled) | `^18.3.1` | `18.3.1` | MIT |
| `react-router-dom` | Client runtime (bundled) | `^7.18.5` | `7.18.5` | MIT |
| `axios` | Client runtime (bundled) | `^1.7.4` | `1.21.1` | MIT |
| `react-toastify` | Client runtime (bundled) | `^10.0.5` | `10.0.6` | MIT |
| `vite` | Build-time tool | `^8.3.8` | `8.3.8` | MIT |
| `@vitejs/plugin-react` | Build-time tool | `^6.3.0` | `6.3.0` | MIT |
| `tailwindcss` | Build-time tool | `^3.4.10` | `3.4.19` | MIT |
| `postcss` | Build-time tool | `^8.4.41` | `8.5.32` | MIT |
| `autoprefixer` | Build-time tool | `^10.4.20` | `10.5.4` | MIT |
| `eslint` | Lint/Dev tool | `^8.57.0` | `8.57.1` | MIT |
| `eslint-plugin-react` | Lint/Dev tool | `^7.35.0` | `7.37.5` | MIT |
| `eslint-plugin-react-hooks` | Lint/Dev tool | `^4.6.2` | `4.6.2` | MIT |
| `eslint-plugin-react-refresh` | Lint/Dev tool | `^0.4.9` | `0.4.26` | MIT |
| `@types/react` | Editor/Type metadata | `^18.3.3` | `18.3.31` | MIT |
| `@types/react-dom` | Editor/Type metadata | `^18.3.0` | `18.3.7` | MIT |

- **Native / OS Prerequisites:** None required for application code build or static serving.
- **Peer Dependency Status:** Clean (`npm ls --all` passes with `0` peer or invalid dependency errors; `--legacy-peer-deps` is no longer required for modern installs, though passing it remains harmless).

---

## 3. Installation and Build

- **Working Directory:** `frontend/`
- **Dependency Installation Command:** `npm ci` (standard reproducible install; dev tools are excluded automatically by `vite build` output)
- **Development Server Command:** `npm run dev` (`vite`)
- **Production Build Command:** `npm run build` (`vite build`)
- **Preview Command:** `npm run preview` (`vite preview`)
- **Lint Command:** `npm run lint` (`eslint . --ext js,jsx --report-unused-disable-directives --max-warnings 0`)
- **Test Command:** None in `package.json` *(External Playwright + `axe-core` suite executed separately).*
- **Environment Template:** `frontend/.env.example`
- **Build Output Directory:** `frontend/dist/`
- **Expected Build Artifacts:** `dist/index.html`, `dist/hero-campaign.webp`, `dist/hero-campaign-mobile.webp`, `dist/assets/*.js`, `dist/assets/*.css`, `dist/assets/*.webp`

---

## 4. Production Serving Requirements

- **Production Artifact Type:** Pure static HTML, CSS, JavaScript, and WebP assets. **No Node.js runtime process is required in production** to serve the built storefront.
- **Static Serving & SPA Fallback:** Unmatched non-file routes (`/collection`, `/product/:id`, `/orders`, `/verify`, etc.) **must fall back to `/index.html`** with HTTP `200` for React Router SPA history routing.
- **Application Base Path:** `/` (root).
- **Asset Paths:** `/assets/*` and `/hero-campaign*.webp` relative to `/`.
- **API Endpoint Expectations:** Same-origin `/api/*` relative paths when `VITE_BACKEND_URL` is unset in production builds.
- **Browser Compatibility:** Modern ES2020+/CSS-grid browsers; verified in Chrome `158.0.8127.88`; Safari, Firefox, and Edge remain untested.

---

## 5. Ports and Networking

- **Development Server Port:** `5173` (`frontend/vite.config.js`), preview default port `4173`.
- **Dev Network Binding:** `server.host: true` (`vite` binds all interfaces during dev). `/api` dev proxy target configurable via `XSHOP_API_PROXY_TARGET` (default `http://127.0.0.1:4000`).
- **Production Serving Port:** **Assigned by serving infrastructure** (static bundle only).
- **Public External Connectivity (Client Browser):** `https://fonts.googleapis.com`, `https://fonts.gstatic.com`, Cloudinary CDN (`res.cloudinary.com`), Stripe Checkout redirects, and Razorpay Checkout (`https://checkout.razorpay.com/v1/checkout.js` loaded dynamically on demand by `PlaceOrder.jsx`).

---

## 6. Configuration (Environment Variable Matrix)

See [`frontend/.env.example`](./.env.example). All `VITE_*` variables are inlined into compiled public client JS at build time.

| Variable Name | Purpose | Required | Sensitivity | Phase | Safe Example Value | Default Value | Missing Behavior |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `VITE_BACKEND_URL` | Override API base URL (`""` or unset auto-detects) | Optional | Public | Build-time | `""` or `https://api.example.com` | Unset (auto-detect) | Tries same-origin `/api/*` first (Ingress/Vite proxy), then auto-switches to `<protocol>//<hostname>:4000` in standalone Docker/VM setups |
| `VITE_RAZORPAY_KEY_ID` | Public Razorpay publishable key ID for modal checkout | Optional (Required for Razorpay) | Public key | Build-time | `rzp_test_xxxxxxxxxxxxxx` | `""` | Razorpay modal lacks public key |
| `VITE_SUPPORT_PHONE` | Client care phone label | Optional | Public | Build-time | `+91 (40) 555-0132` | `+91 (40) 555-0132` | Uses default `siteConfig` phone |
| `VITE_SUPPORT_PHONE_HREF` | `tel:` href for support link | Optional | Public | Build-time | `tel:+91405550132` | `tel:+91405550132` | Uses default `tel:` URI |
| `VITE_SUPPORT_EMAIL` | Customer support email | Optional | Public | Build-time | `support@xshop.com` | `support@xshop.com` | Uses `support@xshop.com` |
| `XSHOP_API_PROXY_TARGET` | Dev Vite `/api` proxy target | Optional | Internal dev | Dev server | `http://127.0.0.1:4000` | `http://127.0.0.1:4000` | Proxies `/api` to `127.0.0.1:4000` |

---

## 7. Integration Requirements

- Consumes `/api/product/list`, `/api/user/{register,login,profile,add-address,wishlist/get,wishlist/toggle}`, `/api/cart/{get,add,update}`, `/api/coupon/validate` (sending authenticated `token` header), and `/api/order/{place,stripe,verifyStripe,razorpay,verifyRazorpay,userorders,cancel}`.
- `Verify.jsx` forwards Stripe's `session_id` query parameter (`sessionId`) to `/api/order/verifyStripe`.
- `ShopContext.jsx` automatically clears invalid/expired customer `token` values upon `401` or auth failure payloads, enforces `10s` catalog timeouts with 2 bounded retries, deduplicates active requests, and preserves prior loaded items on failed background refreshes.

---

## 8. Operational Characteristics

- **Measured Build Duration:** `3.67s` (zero Vite deprecation warnings under `@vitejs/plugin-react@6.3.0`).
- **Measured Build Artifact Size:** `index-CzRLmKfp.js` `309.33 kB` / `98.98 kB` gzip; `PlaceOrder-KbtbZw89.js` `15.92 kB` / `5.17 kB` gzip; CSS `42.10 kB` / `8.75 kB` gzip.
- **`localStorage` Usage:** `token` (customer session JWT) and `xshop_recently_viewed`; `sessionStorage`: None.
- **Logging:** Dev-only `console.warn`/`error` when `import.meta.env.DEV` is true; explicit Axios timeouts (`10s`–`15s`) across customer API calls.
- **Availability Check:** Static root `GET /` returning `200` `index.html`.

---

## 9. Verification

Final verification checks (2026-11-30):
1. `cd frontend && npm ls --all`: **Passed** (`0` peer errors).
2. `cd frontend && npm audit` & `npm audit --omit=dev`: **`0` vulnerabilities**.
3. `cd frontend && npm run lint`: **Passed** (`0` errors, `0` warnings).
4. `cd frontend && npm run build`: **Passed** (`126` modules in `3.67s`).
5. **Playwright + `axe-core` (`task-1638` & standalone Docker SPA auto-connect test, Chrome `158.0.8127.88`):** `0` overflows (`320`–`2560px`, landscape, `200%` zoom, all subpages), `0` broken images, all 39 functional assertions passed, standalone unproxied SPA (`127.0.0.1:<port>`) auto-discovered `:4000` backend seamlessly, `0` `axe-core` violations across `8` storefront views, lab FCP `260 ms`. Live SaaS gateways & non-Chrome browsers remain untested.
