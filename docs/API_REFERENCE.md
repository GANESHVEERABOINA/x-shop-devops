# X·SHOP — Backend API Reference

Verified against implemented source routes & controllers in `backend/` as of **2026-11-29**.
Base Path: `/api` (plus `/`, `/healthz`, `/readyz`).
Authentication Header: `token: <jwt>` or `Authorization: Bearer <jwt>`.

---

## 1. Health & Readiness Endpoints

| Method | Path | Auth | Status Codes | Response |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/` | Public | `200` | Plain text `"API Working"` |
| `GET` | `/healthz` | Public | `200` | `{ "status": "ok" }` |
| `GET` | `/readyz` | Public | `200` / `503` | `200`: `{ "status": "ready" }` \| `503`: `{ "status": "not-ready" }` (`checkDatabaseReady`) |

---

## 2. User, Auth & Wishlist (`/api/user`)

Source: `backend/routes/userRoute.js`, `backend/controllers/userController.js`
Rate Limiting: Auth endpoints (`/register`, `/login`, `/admin`) limit to `25` requests per `15` minutes (`429` JSON error when exceeded).

| Method | Path | Auth | Request Schema | Responses |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/user/register` | Public | `{ "name": string, "email": string, "password": string (>=8 chars) }` | `201`: `{ "success": true, "token": "<jwt-7d>" }` \| `400` \| `409` \| `429` |
| `POST` | `/api/user/login` | Public | `{ "email": string, "password": string }` | `200`: `{ "success": true, "token": "<jwt-7d>" }` \| `401`: `{ "success": false, "message": "Invalid email or password" }` \| `429` |
| `POST` | `/api/user/admin` | Public | `{ "email": string, "password": string }` | `200`: `{ "success": true, "token": "<jwt-12h>", "admin": { ... } }` \| `401`: `{ "success": false, "message": "Invalid email or password" }` \| `429` |
| `GET` | `/api/user/profile` | `authUser` | — | `200`: `{ "success": true, "userData": { "_id", "name", "email", "cartData", "wishlist", "addresses" } }` \| `401` |
| `POST` | `/api/user/add-address` | `authUser` | `{ "address": { "street", "city", "phone", ... } }` | `200`: `{ "success": true, "addresses": [...] }` \| `400` \| `401` |
| `POST` | `/api/user/wishlist/toggle` | `authUser` | `{ "itemId": string }` | `200`: `{ "success": true, "wishlist": [string] }` \| `400` \| `401` |
| `POST` | `/api/user/wishlist/get` | `authUser` | — | `200`: `{ "success": true, "wishlist": [string] }` \| `401` |

---

## 3. Products (`/api/product`)

Source: `backend/routes/productRoute.js`, `backend/controllers/productController.js`

| Method | Path | Auth / RBAC | Request Schema | Responses |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/product/list` | Public | None (unpaginated) | `200`: `{ "success": true, "products": [Product] }` |
| `POST` | `/api/product/single` | Public | `{ "productId": ObjectId }` | `200`: `{ "success": true, "product": Product }` \| `400` \| `404` |
| `POST` | `/api/product/add` | `adminAuth` + `requireRole('Primary Admin', 'Manager', 'Inventory Manager')` | `multipart/form-data`: text fields + `image1`..`image4` (JPEG/PNG/WebP/AVIF <= 5 MB) | `201`: `{ "success": true, "message": "Product Added" }` \| `400` \| `401` \| `403` |
| `POST` | `/api/product/update` | `adminAuth` + `requireRole('Primary Admin', 'Manager', 'Inventory Manager')` | `{ "id": ObjectId, "name"?, "price"?, "sizes"?, "soldOut"?, "bestseller"?, "category"?, "subCategory"? }` | `200`: `{ "success": true, "product": Product }` \| `400` \| `401` \| `403` \| `404` |
| `POST` | `/api/product/remove` | `adminAuth` + `requireRole('Primary Admin', 'Manager', 'Inventory Manager')` | `{ "id": ObjectId }` | `200`: `{ "success": true, "message": "Product Removed" }` \| `400` \| `401` \| `403` \| `404` |

---

## 4. Cart (`/api/cart`)

Source: `backend/routes/cartRoute.js`, `backend/controllers/cartController.js`

| Method | Path | Auth | Request Schema | Responses |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/cart/get` | `authUser` | — | `200`: `{ "success": true, "cartData": object }` \| `401` |
| `POST` | `/api/cart/add` | `authUser` | `{ "itemId": ObjectId, "size": string }` | `200`: `{ "success": true, "message": "Added To Cart" }` \| `400` \| `401` \| `404` |
| `POST` | `/api/cart/update` | `authUser` | `{ "itemId": string, "size": string, "quantity": integer (0..99) }` | `200`: `{ "success": true, "message": "Cart Updated" }` \| `400` \| `401` |

---

## 5. Orders & Payments (`/api/order`)

Source: `backend/routes/orderRoute.js`, `backend/controllers/orderController.js`
Note: All order creation endpoints recompute item pricing/availability exclusively from MongoDB `products` and reserve valid coupons atomically; client-supplied prices are ignored.

| Method | Path | Auth / RBAC | Request Schema | Responses |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/order/place` | `authUser` | `{ "items": [{ "_id", "size", "quantity" }], "address": Address, "paymentMethod"?: "COD", "couponCode"?: string }` | `201`: `{ "success": true, "orderId": ObjectId }` \| `400` \| `401` \| `404` |
| `POST` | `/api/order/stripe` | `authUser` | `{ "items": [...], "address": Address, "couponCode"?: string }` | `200`: `{ "success": true, "session_url": string }` \| `400` \| `401` \| `404` \| `503` (if Stripe unconfigured) |
| `POST` | `/api/order/verifyStripe` | `authUser` | `{ "orderId": ObjectId, "success": "true" \| "false", "sessionId"?: string }` | `200`: `{ "success": boolean }` (verifies via `stripe.checkout.sessions.retrieve` + ownership) \| `400` \| `401` \| `403` \| `404` \| `503` |
| `POST` | `/api/order/razorpay` | `authUser` | `{ "items": [...], "address": Address, "couponCode"?: string }` | `200`: `{ "success": true, "order": RazorpayOrder }` \| `400` \| `401` \| `404` \| `503` |
| `POST` | `/api/order/verifyRazorpay` | `authUser` | `{ "razorpay_order_id": string, "razorpay_payment_id": string, "razorpay_signature": string }` | `200`: `{ "success": true, "message": "Payment Successful" }` (verifies HMAC-SHA256 + ownership + paid amount) \| `400` \| `401` \| `403` \| `404` \| `503` |
| `POST` | `/api/order/userorders` | `authUser` | — | `200`: `{ "success": true, "orders": [Order] }` \| `401` |
| `POST` | `/api/order/cancel` | `authUser` | `{ "orderId": ObjectId }` | `200`: `{ "success": true }` (owner-only, non-delivered) \| `400` \| `401` \| `404` |
| `POST` | `/api/order/list` | `adminAuth` | — | `200`: `{ "success": true, "orders": [Order] }` \| `401` |
| `POST` | `/api/order/status` | `adminAuth` + `requireRole('Primary Admin', 'Manager', 'Order Manager')` | `{ "orderId": ObjectId, "status": enum }` | `200`: `{ "success": true }` \| `400` \| `401` \| `403` \| `404` |

---

## 6. Coupons (`/api/coupon`)

Source: `backend/routes/couponRoute.js`, `backend/controllers/couponController.js`

| Method | Path | Auth / RBAC | Request Schema | Responses |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/coupon/validate` | `authUser` + rate limit (`40` req / `15` min) | `{ "code": string, "subtotal": number }` | `200`: `{ "success": true, "discountAmount": number, "coupon": { ... } }` \| `400` \| `401` \| `429` |
| `GET` | `/api/coupon/list` | `adminAuth` | — | `200`: `{ "success": true, "coupons": [Coupon] }` \| `401` |
| `POST` | `/api/coupon/create` | `adminAuth` + `requireRole('Primary Admin', 'Manager')` | `{ "code", "discountType", "discountValue", "minOrderAmount"?, "desc"?, "limit"? }` | `201`: `{ "success": true, "coupon": Coupon }` \| `400` \| `401` \| `403` \| `409` |
| `POST` | `/api/coupon/toggle` | `adminAuth` + `requireRole('Primary Admin', 'Manager')` | `{ "id": ObjectId }` | `200`: `{ "success": true, "coupon": Coupon }` \| `400` \| `401` \| `403` \| `404` |
| `POST` | `/api/coupon/delete` | `adminAuth` + `requireRole('Primary Admin', 'Manager')` | `{ "id": ObjectId }` | `200`: `{ "success": true }` \| `400` \| `401` \| `403` \| `404` |

---

## 7. Admin Operations, Health, Finances & Team (`/api/admin`)

Source: `backend/routes/adminRoute.js`, `backend/controllers/adminController.js`

| Method | Path | Auth / RBAC | Request / Response Notes |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/me` | `adminAuth` | `200`: `{ "success": true, "admin": { "_id", "name", "email", "role", "isPrimary" } }` |
| `GET` | `/api/admin/health` | `adminAuth` | `200`: `{ "success": true, "backend": { "online" }, "database": { "online", "state", "pingMs" }, "adminAuth": { "valid", "role" }, "timestamp" }` |
| `GET` | `/api/admin/expenses/list` | `adminAuth` | `200`: `{ "success": true, "expenses": [Expense] }` |
| `POST` | `/api/admin/expenses/add` | `adminAuth` + `requireRole('Primary Admin', 'Manager')` | `201` on `{ "category", "amount", "note"? }`; `400`/`403` on invalid/forbidden |
| `POST` | `/api/admin/expenses/delete` | `adminAuth` + `requireRole('Primary Admin', 'Manager')` | `200` on `{ "id": ObjectId }`; `400`/`403`/`404` |
| `GET` | `/api/admin/list` | `adminAuth` | `200`: `{ "success": true, "admins": [AdminSummary], "currentAdmin": AdminProfile }` |
| `POST` | `/api/admin/add` | `adminAuth` + `requireRole('Primary Admin')` | `201` on `{ "name", "email", "password" (>=8 chars), "role" }`; `400`/`403`/`409` |
| `POST` | `/api/admin/update-role` | `adminAuth` + `requireRole('Primary Admin')` | `200` on `{ "id": ObjectId, "role" }`; `400`/`403`/`404` |
| `POST` | `/api/admin/remove` | `adminAuth` + `requireRole('Primary Admin')` | `200` on `{ "id": ObjectId }`; `400`/`403`/`404` |

---

## 8. Unsupported Capabilities

Rate limiting/security headers exist on Express; **pagination**, **Stripe/Razorpay webhooks**, **password reset**, **MFA**, and **SSO** remain unimplemented.
