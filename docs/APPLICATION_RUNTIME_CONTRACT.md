# X-SHOP application runtime contract

Build the frontend, admin and backend once per release. Promote identical image digests between environments. The application does not discover backend hosts or ports from the browser.

## Routing contract

A deployment gateway must expose a single public origin, preserving the request path:
- /api/* -> backend (default internal port 4000)
- /admin/* -> admin (internal port 8080)
- /* -> storefront (internal port 8080)

Route /api and /admin before the catch-all. Terminate TLS at the gateway. Directly opening a standalone storefront or admin container port without API routing is not a supported production deployment. Local Vite development proxies /api using XSHOP_API_PROXY_TARGET (default http://127.0.0.1:4000). The admin production path is /admin/. Its storefront health check assumes the shared gateway, not two separate Vite servers.

## Backend runtime environment

Required: MONGODB_URI, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD.
Optional:
- PORT: integer, default 4000.
- MONGODB_DB_NAME: default xshop; preserve the existing name during migration unless intentionally moving data.
- PUBLIC_APP_URL: canonical HTTP(S) origin without a path; required when Stripe is enabled.
- CORS_ALLOWED_ORIGINS: comma-separated explicit HTTP(S) origins; FRONTEND_URL remains a legacy alias for CORS only. Existing same-host/loopback behavior remains when no allowlist is configured. Set an explicit allowlist in production.
- CLOUDINARY_NAME, CLOUDINARY_API_KEY, CLOUDINARY_SECRET_KEY: configure together for uploads.
- STRIPE_SECRET_KEY: optional; leave unset if unused.
- RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET: configure together or leave both unset.
- SUPPORT_EMAIL, SUPPORT_PHONE, SUPPORT_PHONE_HREF: optional public support details; defaults are in config/env.js.

Set PUBLIC_APP_URL explicitly before enabling Stripe; do not rely on the previous FRONTEND_URL redirect behavior. The Razorpay public key is delivered by the order creation API. Public support settings are read from GET /api/config/public at browser startup, with defaults on failure. Secrets must not enter browser config or frontend/admin builds. Secret injection and rotation are infrastructure responsibilities; restart backend processes when environment variables change.

Health: backend /healthz (liveness) and /readyz (database readiness), frontend and admin /healthz (static-server liveness). Smoke-test /api/product/list through the gateway and ensure JSON, not HTML. Test admin sign-in and catalog, storefront catalog, and payment integrations using test credentials before promotion.

## Verification

Run npm ci, npm run lint and npm run build in frontend/admin; run npm ci, npm run lint and npm test in backend. Run gateway integration tests in each target environment with identical image digests. No Helm, CI pipeline, Vault or infrastructure changes are included in this refactor.
