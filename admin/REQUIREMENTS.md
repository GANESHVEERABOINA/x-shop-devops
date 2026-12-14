# Admin Application Requirements — X·SHOP Operations Console

## 1. Application Information

| Field | Value |
| :--- | :--- |
| **Application Name** | `admin` (X·SHOP Admin Console) |
| **Administrative Purpose** | Store operations dashboard, order fulfillment management, product catalog CRUD, sales analytics, expense tracking, coupon management, and team role administration |
| **Source Directory** | `admin/` |
| **Application Type** | Single-Page Application (SPA) compiled into static web assets mounted at `/admin/` in production |
| **Programming Language** | JavaScript (ES Modules, React JSX) |
| **Declared Version** | `0.0.0` (`admin/package.json`) |
| **Verified Git Base Revision** | `7d8f1ef7e4642be32e203c504cbaaf64c999aada` (with finalized Phase 5 application improvements in workspace) |
| **Last Verification Date** | 2026-11-29 |

---

## 2. Technology and Runtime Requirements

### Verified Build Runtime
- **Verified Node.js Version:** `v20.20.2`
- **Verified npm Version:** `11.18.0`
- **Lockfile Format:** `package-lock.json` (`lockfileVersion: 3`, `341` packages)
- **Declared `engines` (`admin/package.json`):** `"node": "^20.19.0 || >=22.12.0"`, `"npm": ">=10.0.0"`

### Client Runtime Dependencies vs. Build-Time Tools (Admin-Specific Exact Versions)

| Package | Category | Declared Range (`package.json`) | Exact Installed Version (`package-lock.json`) | License |
| :--- | :--- | :--- | :--- | :--- |
| `react` | Client runtime (bundled) | `^18.3.1` | `18.3.1` | MIT |
| `react-dom` | Client runtime (bundled) | `^18.3.1` | `18.3.1` | MIT |
| `react-router-dom` | Client runtime (bundled) | `^7.18.6` | `7.18.6` | MIT |
| `axios` | Client runtime (bundled) | `^1.7.4` | `1.21.1` | MIT |
| `react-toastify` | Client runtime (bundled) | `^10.0.5` | `10.0.6` | MIT |
| `vite` | Build-time tool | `^8.3.8` | `8.3.8` | MIT |
| `@vitejs/plugin-react` | Build-time tool | `^6.3.0` | `6.3.0` | MIT |
| `tailwindcss` | Build-time tool | `^3.4.10` | `3.4.15` | MIT |
| `postcss` | Build-time tool | `^8.4.41` | `8.5.32` | MIT |
| `autoprefixer` | Build-time tool | `^10.4.20` | `10.4.20` | MIT |
| `eslint` | Lint/Dev tool | `^8.57.0` | `8.57.1` | MIT |
| `eslint-plugin-react` | Lint/Dev tool | `^7.35.0` | `7.37.2` | MIT |
| `eslint-plugin-react-hooks` | Lint/Dev tool | `^4.6.2` | `4.6.2` | MIT |
| `eslint-plugin-react-refresh` | Lint/Dev tool | `^0.4.9` | `0.4.14` | MIT |
| `@types/react` | Editor/Type metadata | `^18.3.3` | `18.3.12` | MIT |
| `@types/react-dom` | Editor/Type metadata | `^18.3.0` | `18.3.1` | MIT |

- **Charting Libraries:** None (native React + SVG).
- **Peer Dependency Status:** Clean (`npm ls --all` passes with zero peer conflicts; zero warnings).

---

## 3. Installation and Build

- **Working Directory:** `admin/`
- **Dependency Installation Command:** `npm ci`
- **Development Server Command:** `npm run dev` (`vite`)
- **Production Build Command:** `npm run build` (`vite build`) — sets `base: '/admin/'` when `mode === 'production'`.
- **Preview Command:** `npm run preview` (`vite preview`)
- **Lint Command:** `npm run lint` (`eslint . --ext js,jsx --report-unused-disable-directives --max-warnings 0`)
- **Test Command:** None in `package.json` *(External Playwright + `axe-core` suite executed separately).*
- **Environment Template:** `admin/.env.example`
- **Build Output Directory:** `admin/dist/`
- **Expected Build Artifacts:** `dist/index.html`, `dist/assets/*.js`, `dist/assets/*.css`, `dist/assets/upload_area*.png`, `dist/assets/parcel_icon*.svg`.

---

## 4. Production Serving Requirements

- **Static Build Requirement:** Compiles into static assets requiring **no Node.js runtime process in production**.
- **Base Path & Routing Fallback:**
  - Exact `/admin` requests should redirect/normalize to `/admin/`.
  - `/admin/*` non-file paths must fall back to `/admin/index.html` with HTTP `200` for SPA deep links and refreshes.
  - Static assets under `admin/dist/assets/` are referenced as `/admin/assets/*`.
- **API Expectations:** Same-origin `/api/*` relative calls when `VITE_BACKEND_URL` is unset.

---

## 5. Ports and Networking

- **Development Server Port:** `5174`, base `/`, network binding `server.host: true`; dev `/api` proxy target configurable via `XSHOP_API_PROXY_TARGET` (default `http://127.0.0.1:4000`). Preview port `4173`.
- **Production Listening Port:** **Assigned by serving infrastructure** (static bundle only).

---

## 6. Configuration (Environment Variable Matrix)

See [`admin/.env.example`](./.env.example). All `VITE_*` variables are public build-time values; never store passwords or secrets here.

| Variable Name | Purpose | Required | Sensitivity | Phase | Safe Example Value | Default Value | Missing Behavior |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `VITE_BACKEND_URL` | Backend API base URL (`""` or unset auto-detects) | Optional | Public | Build-time | `""` or `https://api.example.com` | Unset (auto-detect) | Tries same-origin `/api/*` first (Ingress/Vite proxy), then auto-switches to `<protocol>//<hostname>:4000` in standalone Docker/VM setups |
| `VITE_FRONTEND_URL` | Optional separate storefront URL for health display | Optional | Public | Build-time | `https://shop.example.com` | Unset | Checks same-origin `/` |
| `VITE_SUPPORT_EMAIL` | Admin login help contact address | Optional | Public | Build-time | `support@xshop.com` | `support@xshop.com` | Uses `support@xshop.com` |
| `XSHOP_API_PROXY_TARGET` | Dev Vite `/api` proxy target | Optional | Internal dev | Dev server | `http://127.0.0.1:4000` | `http://127.0.0.1:4000` | Proxies `/api` to `127.0.0.1:4000` |

---

## 7. Authentication and Authorization Requirements

- **Authentication Mechanism:** Email + password sign-in via `POST /api/user/admin` issuing a signed JWT (`expiresIn: '12h'`).
- **Token Handling:** Stored in `localStorage.adminToken` and sent in HTTP `token` header. `App.jsx` automatically expires/clears local sessions on `401`/`403` or auth-failure responses.
- **Role-Based Access Control (Enforced Backend + Reflected in UI):**
  - `Primary Admin`: full access including Team provisioning, role changes, and revocation (`/api/admin/{add,update-role,remove}`).
  - `Manager`: Orders, catalog, coupons, and expenses; blocked from Team mutations (`403`).
  - `Inventory Manager`: Catalog mutations (`/api/product/{add,update,remove}`); blocked from Orders/Coupons/Expenses mutations (`403`).
  - `Order Manager`: Order fulfillment status updates (`/api/order/status`); blocked from Catalog/Coupons/Expenses mutations (`403`).
  - `Viewer`: Read-only dashboard/reports visibility; blocked from all mutations (`403`).
- **Remaining Limitations & Unsupported Features:** Client tokens still reside in `localStorage` rather than `HttpOnly` cookies (no server-side Primary Admin JWT revocation list upon logout); self-service password reset, MFA/TOTP, and Enterprise SSO remain unsupported. Secondary admin temp password floor is now `8` characters (`Team.jsx`).

---

## 8. Operational Dependencies

Consumes `/api/user/admin`, `/api/admin/{me,health,list,add,update-role,remove,expenses/*}`, `/api/product/{list,add,update,remove}`, `/api/order/{list,status}`, and `/api/coupon/{list,create,toggle,delete}` with explicit `8s`–`20s` timeouts and safe `4xx` validation error handling.

---

## 9. Verification

Final verification checks (2026-11-30):
1. `cd admin && npm ls --all`: **Passed** (`0` peer errors).
2. `cd admin && npm audit` & `npm audit --omit=dev`: **`0` vulnerabilities**.
3. `cd admin && npm run lint`: **Passed** (`0` errors, `0` warnings).
4. `cd admin && npm run build`: **Passed** (`101` modules in `3.75s`, zero Vite warnings).
5. **Playwright + `axe-core` (`task-1638` & standalone `/admin/` SPA auto-connect test, Chrome `158.0.8127.88`):** `0` overflows across `320`–`2560px`, all admin assertions passed, standalone unproxied `/admin/` SPA auto-discovered `:4000` and signed in cleanly, `0` `axe-core` violations across `12` admin views, lab FCP `536 ms`. Live SaaS backends and Safari/Firefox/Edge remain untested.
