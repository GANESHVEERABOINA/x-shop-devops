# X·SHOP — Application Engineering Audit Report

Audit Date: **2026-11-29** | Synchronized Post-Remediation (Phase 7)

---

## 1. Confirmed Application Findings & Resolution Status

| ID | App | Affected File | Root Cause & Impact | Severity | Implemented Remediation | Regression Risk | Verification & Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| APP-01 | `backend` | `backend/controllers/orderController.js` | Trusted client `items[i].price` for totals (`placeOrder`, `placeOrderStripe`, `placeOrderRazorpay`) | **Critical** | `buildVerifiedOrderItems()` loads `productModel` from MongoDB, validates existence/`soldOut`/size/integer qty, and computes totals strictly server-side | Low | **Resolved & Verified** (`backend/tests/security-and-logic.test.js`) |
| APP-02 | `backend` | `backend/controllers/orderController.js` | `verifyStripe` trusted `req.body.success === "true"` without checking Stripe API or ownership and blindly deleted orders | **Critical** | Enforces `order.userId === userId`, retrieves real Stripe session status/amount/metadata, and limits unpaid cancellation deletes strictly to owner | Low | **Resolved & Verified** (`backend/tests/security-and-logic.test.js`) |
| APP-03 | `backend` | `backend/controllers/orderController.js` | `placeOrder` marked `payment: true` on `paymentMethod === "UPI"` without gateway proof | **High** | `/api/order/place` accepts COD only (`payment: false`); non-COD returns `400` | Low | **Resolved & Verified** (`backend/tests/security-and-logic.test.js`) |
| APP-04 | `backend` | `backend/models/userModel.js` | `wishlist` absent from `userSchema`, so Mongoose dropped saved wishlists | **High** | Added `wishlist: { type: [String], default: [] }` to `userSchema` | Very Low | **Resolved & Verified** (`schema` assertion passed; live DB E2E pending staging) |
| APP-05 | `backend` | `backend/controllers/orderController.js` | Top-level `new Stripe()` / `new razorpay()` crashed boot when keys omitted | **High** | Replaced eager clients with lazy `getStripeClient()` / `getRazorpayClient()` returning `503` when unconfigured | Low | **Resolved & Verified** (`503` unit test passed) |
| APP-06 | `backend` | `backend/middleware/multer.js`, `productController.js` | `diskStorage` leaked temp upload files and accepted arbitrary MIME types/sizes | **High** | Switched to `multer.memoryStorage()` (`5 MB`, `4` files, JPEG/PNG/WebP/AVIF filter) streaming via `upload_stream` | Low | **Resolved & Verified** (`eslint` & code review; live Cloudinary upload pending staging) |
| APP-07 | `frontend` | `frontend/src/pages/PlaceOrder.jsx` | Expected `window.Razorpay` without loading `checkout.razorpay.com/v1/checkout.js` | **High** | Added on-demand `loadRazorpayScript()` loader + auth header on coupon validate + explicit timeouts | Low | **Resolved & Verified** (build, lint, Playwright checkout QA) |
| APP-08 | `backend` | `backend/controllers/orderController.js` | Coupon check-then-increment race could exceed usage `limit` | **High** | Atomic conditional `couponModel.findOneAndUpdate` with rollback helper if gateway creation fails | Low | **Resolved** (atomic query & rollback implemented; live DB concurrency test pending staging) |
| APP-09 | `backend` | `backend/server.js`, `backend/app.js` | Missing startup env check & `SIGTERM`/`SIGINT` graceful shutdown | **Medium** | Added `validateStartupConfig()`, HTTP close + `mongoose.connection.close()` on signals | Very Low | **Resolved** (clean modular `createApp()` factory verified) |
| APP-10 | `backend` | `backend/models/{order,product,expense}Model.js` | Missing indexes on frequent sort/filter fields | **Medium** | Added indexes on orders (`userId, date`, `date`), products (`category, subCategory`, `date`), expenses (`date`) | Very Low | **Resolved** (schema assertions verified) |
| APP-11 | `backend` | `backend/models/orderModel.js` | Missing `deliveryFee`, `discountAmount`, `couponCode` fields; no per-SKU stock count | **Medium** | Persisted `deliveryFee`, `discountAmount`, `couponCode` on `orderSchema` | Low | **Partially Resolved** *(Breakdown persisted; SKU numeric inventory remains unsupported)* |
| APP-12 | `backend` | `backend/controllers/cartController.js` | `cartData[itemId][size]` unsafe indexing & negative quantity risk | **Medium** | Enforces `isSafeKey`, integer qty `0..99`, product check on `addToCart`, removes empty size/item entries | Very Low | **Resolved & Verified** (`__proto__` rejection test passed) |
| APP-13 | `frontend` | `frontend/src/context/ShopContext.jsx` | Silent catches failed to clear expired customer `token` | **Medium** | `handleSessionExpired` clears `token`, `userData`, and `wishlist` on `401` / auth errors | Very Low | **Resolved & Verified** (lint/build/Playwright) |
| APP-14 | `frontend`, `admin` | Client pages (`PlaceOrder`, `Orders`, `Profile`, `List`, `Team`, `Finances`, `Discounts`, `Dashboard`) | Missing timeouts on several mutations & pasted fallback strings | **Medium** | Added `10s`–`15s` timeouts and `getSafeClientMessage` / `getSafeAdminErrorMessage` | Very Low | **Resolved & Verified** (`0` lint warnings, Playwright QA) |
| APP-15 | `backend` | `backend/controllers/*`, `routes/productRoute.js` | Raw `error.message` returns, `200` error statuses, informal comments | **Medium** | Sanitized error responses, semantic HTTP statuses (`400`/`401`/`403`/`404`/`409`/`429`/`500`/`503`), clean comments | Low | **Resolved & Verified** (`11/11` backend tests) |
| APP-16 | `backend` | `backend/1`, `backend/dock` | Stray scratch Dockerfile drafts committed inside `backend/` | **Low** | Removed tracked `backend/1` and `backend/dock` | None | **Resolved** |
| APP-17 | `backend` | `backend/package.json`, `eslint.config.js`, `tests/` | No lint script or automated test suite | **Low** | Added ESLint 9 (`npm run lint`) and 11-test security/logic suite (`npm test` via `node --test`) | None | **Resolved & Verified** (`11/11` pass, `0` lint warnings) |
| APP-18 | `frontend` | `frontend/src/pages/PlaceOrder.jsx` | Single-word profile names left `lastName` blank on saved-address checkout, failing hidden required-field validation with toast `"Please review the highlighted shipping fields"` | **High** | Made `lastName` optional (`'Last Name (Optional)'`), preserved `addr.*` name/email/country fallbacks, and auto-expanded address inputs if a saved-address validation error occurs | Very Low | **Resolved & Verified** (`task-1219` single-word profile Playwright checkout pass + `npm run build`/`lint`) |

---

## 2. Remaining Limitations

- Customer/admin JWT tokens remain stored in `localStorage` without an `HttpOnly` cookie session model or Primary Admin JWT revocation list.
- Structured JSON logging with request correlation IDs, active Cloudinary/payment health probes, and product pagination remain unimplemented future improvements.
- Per-SKU numeric quantity tracking (`soldOut` boolean only) and self-service password reset/MFA/SSO remain unsupported.
