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

## Limitations

This is a static text-pattern scanner, not AST analysis, dynamic test harness, penetration test, blockchain verifier, security certification or Pi approval service. Observed means a matching text pattern exists. It does not prove execution, endpoint correctness, secure deployment, real payment settlement or policy compliance. False positives and false negatives are possible.

The browser does not upload pasted source. Never paste secrets, access tokens, personal data or production credentials. The digest detects payload changes; it is not a digital signature, trusted timestamp, identity attestation or tamper-proof transparency log.

## Next engineering gates

1. AST-aware TypeScript/JavaScript analysis with confidence labels and source maps.
2. Framework-specific Pi SDK fixtures and executable integration harness.
3. Backend test adapters for /v2/me, /approve and /complete using Pi Sandbox only.
4. Pi Browser device matrix and real-device regression evidence.
5. Signed attestations only after key management, issuer identity and revocation design.
6. Community benchmark corpus and independent human review.
7. Developer demand validation before a registry or hosted service.

## Adoption hypothesis

A passport may reduce avoidable integration mistakes and help developers explain app readiness to reviewers, users and collaborators. It may attract builders through a free preflight tool and reusable integration templates. It cannot guarantee listing, increase Pi adoption or prove market demand. Measure real usage, repeat runs, resolved findings, successful Sandbox flows and voluntarily published passports.
