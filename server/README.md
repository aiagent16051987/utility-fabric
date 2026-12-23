# Pi Platform Sandbox backend

Zero-dependency reference backend for the Utility Fabric Pi Sandbox lab. Requires Node.js 24 or later.

## Run

Copy `.env.example` to a private environment file outside the repository or set environment variables directly:

```sh
PI_API_KEY='YOUR_TESTNET_APP_SERVER_KEY' APP_ORIGIN='https://your-frontend-origin.example' PORT=8787 node server/pi-platform-backend.mjs
```

Never commit `PI_API_KEY`, place it in browser JavaScript, or expose it in a static Pages deployment. For a remote Pi Browser frontend, terminate TLS at a trusted HTTPS reverse proxy and configure the exact allowed origin.

## Routes

- `GET /health` — non-sensitive health status.
- `POST /api/auth/verify` — validates the submitted Pi access token against Platform API `GET /me`; returns only UID and username.
- `POST /api/payments/approve` — accepts only a payment owned by the authenticated user, on Pi Testnet, with the exact Utility Fabric diagnostic amount/memo/metadata; approves it server-side.
- `POST /api/payments/complete` — completes only when Pi reports the transaction verified, the txid matches, and the payment belongs to the authenticated user.

This is a test harness, not a commerce backend. It has no order database, fulfillment, refunds, account/session store, durable audit trail, or production monitoring. It intentionally has no Mainnet mode.
