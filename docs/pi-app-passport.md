# Pi App Passport: research, scope and trust model

## Product hypothesis

Utility Fabric's first differentiated Pi-facing capability is a reproducible Pi App Passport: an offline, exportable assessment record that helps developers identify common integration and listing-readiness gaps before human review or Pi submission.

It is complementary to Pi's Developer Console, MCP workflow, App Studio and SoloHost. It does not register apps, create Pi apps, host Docker containers, submit listings, approve payments or replace Pi review.

## Why this direction

Pi's current developer experience includes AI coding-agent integration through the Developer Web Console and MCP, App Studio for AI-assisted app creation, SoloHost for self-hosted app packaging, and the Pi SDK/Platform API for authentication and payments. A generic Pi AI app builder would duplicate these capabilities. A narrower opportunity worth testing is repeatable assessment across frontend SDK integration, backend token verification, payment server handshake, obvious client-side secret exposure, HTTPS/privacy metadata and evidence readiness.

## Official requirements represented

- Pi apps are web apps using the Pi SDK; frontend and backend both matter.
- The backend verifies access tokens through Platform API /v2/me.
- U2A payments require backend approval and completion; server API keys must never be exposed in frontend code.
- Mainnet listing requirements include a fully functional professional app, Pi authentication, Pi-only transactions, privacy/data minimization, trademark compliance and limited external redirection.

Official sources:
- https://developers.minepi.com/docs/build-first-app/GettingStarted
- https://developers.minepi.com/docs/authenticate-user/Authentication
- https://developers.minepi.com/docs/api-reference/Platform
- https://developers.minepi.com/docs/accept-payment/DevPayFlow
- https://developers.minepi.com/docs/build-first-app/MainnetListing
- https://developers.minepi.com/docs/build-first-app/Production
- https://minepi.com/blog/developer-web-console/
- https://minepi.com/blog/developer-platform-updates/


Pi also has a "Ten Minutes to Transactions" integration-library effort, including JavaScript, React, Next.js and Rails packages. These can scaffold or encapsulate portions of the Pi integration. The scanner recognizes common helper-package markers and deliberately reports manual review rather than assuming the generated integration is correct. It must not require developers to hand-write raw SDK calls when using supported helpers.

Relevant references:
- https://minepi.com/blog/10-minutes-pi-payments/
- https://github.com/pi-apps/pi-sdk-js
- https://github.com/pi-apps/pi-sdk-react
- https://github.com/pi-apps/pi-sdk-nextjs
- https://github.com/pi-apps/pi-sdk-rails

## Implemented MVP

The browser-local scanner accepts app metadata plus frontend/backend source snippets and reports official SDK script, Pi.init, Pi.authenticate, backend /v2/me plus Bearer pattern, common server API key patterns in frontend, common backend environment-variable configuration, payment approval/completion patterns when Pi.createPayment is present, declared Pi-only transaction policy, HTTPS app URL, privacy-policy URL, possible external redirects and basic test-source presence. It creates a deterministic SHA-256 digest of the passport payload and exports JSON.

## Input safety and reproducibility boundaries

The browser-local assessment rejects malformed field types and unsupported transaction-policy values before scanning. It caps application names at 120 characters, URL fields at 2,048 characters each, and frontend/backend source fields at 200,000 characters each. The UI applies matching input limits, while the core validator enforces them independently so callers cannot bypass the boundary by invoking the API directly. Invalid generated timestamps are rejected before a digest is created.

These limits reduce accidental resource exhaustion; they are not a sandbox against hostile browser extensions or compromised devices. Source-pattern checks remain heuristic and can produce false positives and false negatives. They are not AST-based control-flow analysis, taint analysis, dependency analysis or runtime verification.

## Limitations

This is a static text-pattern scanner, not AST analysis, dynamic test harness, penetration test, blockchain verifier, security certification or Pi approval service. Observed means a matching text pattern exists. It does not prove execution, endpoint correctness, secure deployment, real payment settlement or policy compliance. False positives and false negatives are possible.

The browser does not upload pasted source. Never paste secrets, access tokens, personal data or production credentials. The digest detects payload changes; it is not a digital signature, trusted timestamp, identity attestation or tamper-proof transparency log.

## Next engineering gates

1. AST-aware TypeScript/JavaScript analysis with confidence labels and source maps.
2. Framework-specific source adapters and broader generated-code coverage.
3. Pi Browser device matrix and real-device Sandbox regression evidence; current Playwright tests use a mocked SDK.
4. Signed attestations only after key management, issuer identity and revocation design.
5. Community benchmark corpus and independent human review.
6. Developer demand validation before a registry or hosted service.

## Adoption hypothesis

A passport may reduce avoidable integration mistakes and help developers explain app readiness to reviewers, users and collaborators. It may attract builders through a free preflight tool and reusable integration templates. It cannot guarantee listing, increase Pi adoption or prove market demand. Measure real usage, repeat runs, resolved findings, successful Sandbox flows and voluntarily published passports.

## Pi Sandbox runtime and backend harness

The dashboard now has an explicit Pi Sandbox lab. It loads the official Pi SDK only after a user clicks the initialize button, calls `Pi.init({ version: "2.0", sandbox: true })`, checks `Pi.nativeFeaturesList()`, and offers opt-in authentication with `username` and `payments` scopes. The access token remains in memory in the page and is never displayed or persisted. The optional 0.001 Test Pi payment is sandbox-only and requires a developer-operated backend.

### Backend reference implementation

`server/pi-platform-backend.mjs` is a zero-dependency Node.js reference backend. It:
- verifies a user access token through Pi Platform API `GET /me`;
- keeps `PI_API_KEY` server-side only;
- checks payment ownership, direction, Testnet network, exact diagnostic amount/memo/metadata before approval;
- completes only after Pi reports a verified transaction whose txid matches;
- restricts browser CORS to one configured origin, limits request bodies and request rate, and returns no-store responses.

Run locally with Node 24 or later:

```sh
PI_API_KEY='your-server-api-key' APP_ORIGIN='https://your-frontend.example' node server/pi-platform-backend.mjs
```

The API key is a secret: never commit it, paste it into the frontend, or expose it in GitHub Pages. Put the backend behind HTTPS before connecting a remote frontend. This example is a sandbox diagnostic, not a production commerce backend; it does not deliver products or maintain a durable order ledger. Confirm current Pi Developer Terms and Sandbox setup before use.

### Required Pi-side setup

1. Register a separate Testnet app in the Pi Developer Portal (available inside Pi Browser).
2. Configure its Development URL and open the generated Sandbox URL.
3. Authorize the Sandbox code in Pi Utilities.
4. Deploy/run the reference backend with a server-only Testnet app key and exact frontend origin.
5. Open Utility Fabric in the configured Sandbox context; initialize, authenticate, verify identity, then optionally run the 0.001 Test Pi diagnostic.

Pi requires the developer to configure the Development URL and authorize the Sandbox code manually. The project cannot automate that account-level approval. A successful local CI run is not evidence of a successful live Pi Sandbox transaction.

Official references:
- https://developers.minepi.com/docs/build-first-app/Sandbox
- https://developers.minepi.com/docs/api-reference/SdkReference
- https://developers.minepi.com/docs/accept-payment/Payments
- https://developers.minepi.com/docs/api-reference/PlatformAPI

The shared input validator is invoked at both public assessment entry points (`auditPiApp` and `createPiAppPassport`) so limits are enforced before scanning and digest generation.
