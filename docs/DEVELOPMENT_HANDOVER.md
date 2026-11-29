# X·SHOP — Development-to-DevOps Handover Guide

## 1. Document Information

| Field | Value |
| :--- | :--- |
| **Project Name** | X·SHOP E-Commerce Platform (`GANESHVEERABOINA/x-shop-devops`) |
| **Component Versions** | `frontend@0.0.0`, `admin@0.0.0`, `backend@1.0.0` |
| **Verified Git Base Revision** | `7d8f1ef7e4642be32e203c504cbaaf64c999aada` *(plus verified Phase 5 application engineering, security, dependency, lint, and test fixes in workspace; all DevOps/infrastructure files untouched)* |
| **Document Revision** | `2.0` (Phase 7 Synchronized Post-Fix Handover) |
| **Last Verified Date** | 2026-11-29 |
| **Intended Audience** | DevOps & Cloud Engineering Team |
| **Application Release Status** | **Ready for Staging Integration Verification** *(All critical security/pricing/RBAC/dependency audit blockers in application code are resolved and automated unit/UI suites pass; live MongoDB Atlas + Stripe/Razorpay + Cloudinary end-to-end staging tests must run prior to live commercial traffic.)* |

For full per-component details, refer directly to:
- [Frontend Requirements](../frontend/REQUIREMENTS.md)
- [Admin Requirements](../admin/REQUIREMENTS.md)
- [Backend Requirements](../backend/REQUIREMENTS.md)

---

## 2. Application Architecture

```text
+-----------------------+        +-----------------------+
|  Customer Browser     |        |  Administrator Browser|
|  (Route: /)           |        |  (Route: /admin/)     |
|  frontend/ (Static)   |        |  admin/ (Static)      |
+-----------+-----------+        +-----------+-----------+
            |                                |
            | Same-origin HTTP /api/*        | Same-origin HTTP /api/*
            +---------------+----------------+
                            |
                            v
              +-------------+-------------+
              |  Backend REST API Server  |
              |  backend/ (app + server)  |
              |  Port: PORT || 4000       |
              +---+---------+---------+---+
                  |         |         |
       +----------+         |         +----------+
       v                    v                    v
+------+------+      +------+------+      +------+--------+
| MongoDB     |      | Cloudinary  |      | Stripe &      |
| Atlas ("db  |      | Upload/CDN  |      | Razorpay APIs |
| xshop")     |      | (Media)     |      | (Payments)    |
+-------------+      +-------------+      +---------------+
```

- **Frontend (`frontend/`) & Admin (`admin/`)**: Static React 18 / Vite 8 SPAs producing immutable HTML/CSS/JS/WebP assets (`frontend/dist/`, `admin/dist/`). Neither requires a Node runtime in production.
- **Backend (`backend/`)**: Express 4 ESM HTTP API (`backend/app.js` factory + `backend/server.js` lifecycle runner) with Helmet, strict CORS, auth/coupon rate limiting, JWT auth (`12h` admin / `7d` customer), RBAC middleware, memory-buffered image streaming to Cloudinary, and server-authoritative order pricing + Stripe/Razorpay verification.
- **Dev vs. DevOps Separation**: Application documentation describes build commands, artifacts, runtime requirements, ports, variables, health endpoints, and scaling constraints; container/orchestration/ingress/pipeline implementation remains DevOps-owned.

---

## 3. Component Requirements Matrix

| Component | Source Dir | Type | Language | Required `engines` (`package.json`) | npm (`Verified`) | Primary Stack | Install Cmd | Build Cmd | Start / Serve | Output Dir | Dev Port | App Prod Port | Binding | Base Path | Spec |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Storefront | `frontend/` | Static SPA | JS / JSX | `node: ^20.19.0 \|\| >=22.12.0`, `npm: >=10.0.0` | `11.18.0` | React `18.3.1`, Vite `8.3.8` | `npm ci` | `npm run build` | Static files (no Node process) | `frontend/dist/` | `5173` | Assigned by serving infra | Dev: `true` | `/` | [frontend/REQUIREMENTS.md](../frontend/REQUIREMENTS.md) |
| Admin Console | `admin/` | Static SPA | JS / JSX | `node: ^20.19.0 \|\| >=22.12.0`, `npm: >=10.0.0` | `11.18.0` | React `18.3.1`, Vite `8.3.8` | `npm ci` | `npm run build` | Static files (no Node process) | `admin/dist/` | `5174` | Assigned by serving infra | Dev: `true` | `/admin/` | [admin/REQUIREMENTS.md](../admin/REQUIREMENTS.md) |
| Backend API | `backend/` | Node HTTP API | JS (ESM) | `node: ^20.19.0 \|\| >=22.12.0`, `npm: >=10.0.0` | `11.18.0` | Express `4.22.3`, Mongoose `8.24.8` | `npm ci --omit=dev` *(prod)* / `npm ci` | None | `npm start` (`node server.js`) | N/A | Configured `PORT` (`4000`) | `process.env.PORT \|\| 4000` | `0.0.0.0` | `/` & `/api/*` | [backend/REQUIREMENTS.md](../backend/REQUIREMENTS.md) |

---

## 4. Routing Requirements

| Path Prefix | Target Component | Serving Requirements |
| :--- | :--- | :--- |
| `/` | Storefront (`frontend/dist/`) | Serve static assets (`/assets/*`, `/hero-campaign*.webp`); rewrite unmatched non-file paths to `/index.html`. |
| `/admin`, `/admin/` | Admin (`admin/dist/`) | Normalize `/admin` -> `/admin/`; serve `/admin/assets/*`; rewrite unmatched non-file subpaths to `/admin/index.html`. |
| `/api/*` | Backend (`backend/server.js`) | Preserve `/api/...` prefix, pass `token` / `Authorization` headers, and pass `multipart/form-data` uploads (up to 4 x 5 MB images). |
| `/verify` | Storefront SPA | Stripe Checkout return target receiving `?success=...&orderId=...&session_id=...`. |
| `/healthz`, `/readyz` | Backend API | Root-level liveness (`200`) and DB-readiness (`200` / `503`) endpoints. |

---

## 5. Consolidated Configuration Summary

Sanitized templates are committed as [`frontend/.env.example`](../frontend/.env.example), [`admin/.env.example`](../admin/.env.example), and [`backend/.env.example`](../backend/.env.example).

| Scope | Phase | Sensitivity | Variable Names |
| :--- | :--- | :--- | :--- |
| `frontend` | Build-time | Public | `VITE_BACKEND_URL`, `VITE_RAZORPAY_KEY_ID`, `VITE_SUPPORT_PHONE`, `VITE_SUPPORT_PHONE_HREF`, `VITE_SUPPORT_EMAIL` |
| `admin` | Build-time | Public | `VITE_BACKEND_URL`, `VITE_FRONTEND_URL`, `VITE_SUPPORT_EMAIL` |
| `frontend` & `admin` | Dev server only | Internal dev | `XSHOP_API_PROXY_TARGET` (`http://127.0.0.1:4000`) |
| `backend` | Runtime | Non-sensitive / Operational | `PORT`, `FRONTEND_URL`, `ADMIN_EMAIL`, `CLOUDINARY_NAME`, `RAZORPAY_KEY_ID` |
| `backend` | Runtime | **Sensitive Secrets** | `MONGODB_URI`, `JWT_SECRET`, `ADMIN_PASSWORD`, `CLOUDINARY_API_KEY`, `CLOUDINARY_SECRET_KEY`, `STRIPE_SECRET_KEY`, `RAZORPAY_KEY_SECRET` |

---

## 6. Dependency and Runtime Summary

- **Verified Runtime Tools:** Node.js `v20.20.2`, npm `11.18.0`, all 3 lockfiles (`lockfileVersion: 3`) declare `"node": "^20.19.0 || >=22.12.0"` and `"npm": ">=10.0.0"`.
- **Vulnerability & Peer Status:** **`0` vulnerabilities (`npm audit` and `npm audit --omit=dev`)** and clean dependency trees (`npm ls --all`) across `frontend`, `admin`, and `backend`. Reproducible `npm ci` works cleanly without `--legacy-peer-deps`.
- **CI Quality Gates Available Now:** `npm run lint` in all 3 directories (`--max-warnings 0`), plus `npm test` (`node --test`) in `backend/`, and `npm run build` in `frontend/` and `admin/`. *(Note: pre-existing `ci-cd/Jenkinsfile` does not invoke `npm run lint` or `npm test` yet unless updated later by DevOps.)*

---

## 7. Startup, Operations, and Verification Summary

- **Startup:** `backend/server.js` validates `MONGODB_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` at boot, connects MongoDB (`dbName: 'xshop'`) & Cloudinary, binds `0.0.0.0:PORT` (`4000`), and drains HTTP + MongoDB connections cleanly on `SIGTERM`/`SIGINT`. Missing optional Stripe/Razorpay keys return `503` cleanly per endpoint instead of crashing startup.
- **Storage:** Zero local upload disk persistence (`multer.memoryStorage()`, streamed to Cloudinary).
- **Multi-Instance Compatibility:** Safe across instances for catalog, cart, wishlist, atomic coupons, and RBAC; `express-rate-limit` uses default per-instance memory store (pair with upstream/ingress rate limiting or external store if horizontal burst coordination is required).
- **Resource Usage:** Backend live CPU/memory metrics under traffic remain **Not measured**.

---

## 8. Remaining Application Limitations & Staging Prerequisites

1. **Staging E2E Verification Required:** Backend tests use mocked Mongoose models; frontend/admin E2E checks used mocked `/api/*`. Live integration tests against MongoDB Atlas, Cloudinary uploads, and Stripe/Razorpay sandboxes are required before production launch.
2. **Client Token Persistence Model:** JWTs currently live in browser `localStorage` and use custom `token` headers for zero-breaking compatibility; migrating to `HttpOnly; Secure; SameSite` cookies + server-side Primary Admin revocation blocklist remains a recommended post-staging enhancement.
3. **Secret Rotation Recommended:** Local developer disk contains an untracked [`backend/.env`](../backend/.env), and Git history contains past secrets commit objects (`33b9763`). Rotate database, JWT, admin, Cloudinary, and payment keys in Vault/Atlas before going live.
4. **Unsupported Features:** Password reset/recovery emails, MFA/TOTP, Enterprise SSO, inventory per-SKU counts (`soldOut` boolean only), automated payment webhooks, and Cloudinary/payment gateway active health probes remain unimplemented.
5. **Cross-Browser Gaps:** Safari, Firefox, Edge, and physical mobile device testing have not been executed.

---

## 9. Handover Acceptance Checklist

| Item | Status | Evidence |
| :--- | :---: | :--- |
| Three component `REQUIREMENTS.md` files updated & synced | Yes | `frontend/REQUIREMENTS.md`, `admin/REQUIREMENTS.md`, `backend/REQUIREMENTS.md` |
| Runtime `engines` declared across all apps & lockfiles | Yes | `^20.19.0 \|\| >=22.12.0`, `npm >=10.0.0` |
| Dependency vulnerabilities eliminated (`audit` + `audit --omit=dev`) | Yes | `0` vulns across all 3 apps (`docs/DEPENDENCY_AUDIT.md`) |
| Reproducible `npm ci` without peer conflicts | Yes | `npm ls --all` exits `0` across all 3 apps |
| Install, build, start, lint, and test commands verified | Yes | `docs/TEST_REPORT.md` |
| Static vs runtime requirements & ports documented | Yes | Section 3 matrix |
| Sanitized `.env.example` files provided (no secrets in docs) | Yes | `frontend/.env.example`, `admin/.env.example`, `backend/.env.example` |
| Security audit critical/high blockers resolved in code & unit-tested | Yes | `docs/SECURITY_AUDIT.md`, `11/11` `backend/tests/security-and-logic.test.js` |
| Graceful shutdown (`SIGTERM`/`SIGINT`), memory upload, & DB indexes implemented | Yes | `backend/server.js`, `multer.js`, `models/*` |
| Remaining limitations & staging requirements disclosed | Yes | Section 8 & `docs/TEST_REPORT.md` |
