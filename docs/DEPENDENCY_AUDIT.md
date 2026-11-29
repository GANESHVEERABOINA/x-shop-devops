# X·SHOP — Dependency & Runtime Version Audit Report

Audit & Synchronization Date: **2026-11-29**
Verified Runtime Environment: **Node.js `v20.20.2`**, **npm `11.18.0`**, **Lockfile Format: `lockfileVersion: 3`**

---

## 1. Runtime & Reproducibility Summary

- **Declared `engines` Across All Three Apps (`package.json` & `package-lock.json`):** `"node": "^20.19.0 || >=22.12.0"`, `"npm": ">=10.0.0"`.
- **Vulnerability Totals After Remediation (`npm audit` and `npm audit --omit=dev`):**
  - `frontend/`: **`0` vulnerabilities** (`350` lock entries)
  - `admin/`: **`0` vulnerabilities** (`341` lock entries)
  - `backend/`: **`0` vulnerabilities** (`271` lock entries)
- **Dependency Tree Integrity (`npm ls --all`):** Exits **`0` cleanly across all three apps** without requiring `--legacy-peer-deps`.

---

## 2. Frontend Dependencies (`frontend/`)

| Package | Kind | Declared Range | Resolved (`lockfile`) | License | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `react` | Runtime | `^18.3.1` | `18.3.1` | MIT | Current on 18.x |
| `react-dom` | Runtime | `^18.3.1` | `18.3.1` | MIT | Current on 18.x |
| `react-router-dom` | Runtime | `^7.18.5` | `7.18.5` | MIT | Healthy |
| `axios` | Runtime | `^1.7.4` | `1.21.1` | MIT | Current |
| `react-toastify` | Runtime | `^10.0.5` | `10.0.6` | MIT | Current on 10.x |
| `vite` | Dev/Build | `^8.3.8` | `8.3.8` | MIT | Matched to plugin v6 |
| `@vitejs/plugin-react` | Dev/Build | `^6.3.0` | `6.3.0` | MIT | Upgraded (`4.7.0` -> `6.3.0`), clearing Vite 8 peer mismatch & deprecation notices |
| `tailwindcss` | Dev/Build | `^3.4.10` | `3.4.19` | MIT | Healthy on 3.x |
| `postcss` | Dev/Build | `^8.4.41` | `8.5.32` | MIT | Healthy |
| `autoprefixer` | Dev/Build | `^10.4.20` | `10.5.4` | MIT | Healthy |
| `eslint` stack (`eslint`, `plugin-react`, `-hooks`, `-refresh`) | Dev | `^8.57.0` etc. | `8.57.1`, `7.37.5`, `4.6.2`, `0.4.26` | MIT | Clean `0` errors/warnings; optional future upgrade to ESLint 9+/10 flat config |
| `@types/react` / `react-dom` | Dev | `^18.3.3` / `.0` | `18.3.31` / `18.3.7` | MIT | Healthy |

---

## 3. Admin Dependencies (`admin/`)

| Package | Kind | Declared Range | Resolved (`lockfile`) | License | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `react` / `react-dom` | Runtime | `^18.3.1` | `18.3.1` | MIT | Current on 18.x |
| `react-router-dom` | Runtime | `^7.18.6` | `7.18.6` | MIT | Healthy |
| `axios` | Runtime | `^1.7.4` | `1.21.1` | MIT | Current |
| `react-toastify` | Runtime | `^10.0.5` | `10.0.6` | MIT | Current on 10.x |
| `vite` | Dev/Build | `^8.3.8` | `8.3.8` | MIT | Matched to plugin v6 |
| `@vitejs/plugin-react` | Dev/Build | `^6.3.0` | `6.3.0` | MIT | Upgraded (`4.7.0` -> `6.3.0`), clearing peer conflict |
| `tailwindcss` / `postcss` / `autoprefixer` | Dev/Build | `^3.4.10` / `^8.4.41` / `^10.4.20` | `3.4.15` / `8.5.32` / `10.4.20` | MIT | Healthy |
| `eslint` stack | Dev | `^8.57.0` etc. | `8.57.1`, `7.37.2`, `4.6.2`, `0.4.14` | MIT | Clean `0` errors/warnings |
| `@types/react` / `react-dom` | Dev | `^18.3.3` / `.0` | `18.3.12` / `18.3.1` | MIT | Healthy |

*Transitive License Note (`frontend` & `admin`):* Both frontends include CSS utility transitive packages (`lightningcss*`, 12 platform entries) licensed under `MPL-2.0`.

---

## 4. Backend Dependencies (`backend/`)

- **Removed Unused Dependency:** `mongodb@^7.5.0` (removed; `mongoose@8.24.8` provides `mongodb@6.20.0`).
- **Misclassification Corrected:** `nodemon` moved from `dependencies` to `devDependencies` (`3.1.11`, avoiding `minimatch` moderate CVEs introduced in `3.1.12+`).
- **CVE Elimination:** `bcrypt` upgraded `5.1.1` -> `6.0.0` (`allowScripts`: `"bcrypt@6.0.0": true`), removing `@mapbox/node-pre-gyp` and vulnerable `tar@6.2.1`.

| Package | Kind | Declared Range | Resolved (`lockfile`) | License | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `bcrypt` | Runtime | `^6.0.0` | `6.0.0` | MIT | Upgraded; clears `tar` Critical/High CVEs |
| `cloudinary` | Runtime | `^2.4.0` | `2.10.0` | MIT | Healthy |
| `cors` | Runtime | `^2.8.5` | `2.8.5` | MIT | Configured with explicit origin check |
| `dotenv` | Runtime | `^16.4.5` | `16.4.5` | BSD-2-Clause | Healthy |
| `express` | Runtime | `^4.19.2` | `4.22.3` | MIT | Healthy on 4.x |
| `express-rate-limit` | Runtime | `^8.7.5` | `8.7.5` | MIT | Added for brute-force & coupon rate limits |
| `helmet` | Runtime | `^8.3.0` | `8.3.0` | MIT | Added for HTTP security headers |
| `jsonwebtoken` | Runtime | `^9.0.2` | `9.0.2` | MIT | Healthy |
| `mongoose` | Runtime | `^8.5.3` | `8.24.8` | MIT | Bundles `mongodb@6.20.0` |
| `multer` | Runtime | `^1.4.5-lts.1` | `1.4.5-lts.1` | MIT | Transitive `busboy`/`streamsearch` report `UNKNOWN` SPDX license string; candidate for future `multer@2.x` migration review |
| `razorpay` | Runtime | `^2.9.4` | `2.9.5` | MIT | Healthy |
| `stripe` | Runtime | `^16.8.0` | `16.12.0` | MIT | Healthy on 16.x |
| `validator` | Runtime | `^13.12.0` | `13.15.35` | MIT | Healthy |
| `eslint` + `@eslint/js` | Dev | `^9.39.5` | `9.39.5` | MIT | Zero CVEs; minor EOL banner (optional future v10 bump) |
| `nodemon` | Dev | `^3.1.11` | `3.1.11` | MIT | Zero CVEs; moved out of prod deps |

---

## 5. SBOM Capability

`npm sbom` is natively supported in verified `npm 11.18.0`, allowing CycloneDX/SPDX SBOM export cleanly in CI without adding packages.
