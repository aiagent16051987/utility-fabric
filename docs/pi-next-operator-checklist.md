# Pi Next operator checklist

This checklist separates repository-controlled work from owner-side Pi account and device actions. Do not mark an item complete without its evidence.

## Repository and build

- [ ] CI is green for the exact final commit on `main`.
- [ ] Unit tests, server contract tests, Passport AST tests and cross-file consistency tests pass.
- [ ] Production build and Playwright browser regression pass.
- [ ] Public version remains `v0.1.0`.
- [ ] Review the final Git diff and confirm no credentials, access tokens or private user data are present.

Local commands:

```cmd
npm ci
npm test
npm run test:server
npm run test:passport-ast
npm run test:passport-consistency
npm run test:community-modules
npm run build
npm run test:e2e
```

## SoloHost installation

- [ ] Confirm GHCR image `ghcr.io/aiagent16051987/utility-fabric:0.1.0` is public.
- [ ] In Pi Desktop, install the SoloHost package and record the real App ID.
- [ ] Confirm the installed app tab opens and the UI is usable.
- [ ] Verify the local health status and review logs for errors.
- [ ] Confirm the actual Pi Browser authentication flow using the owner's account. Never use a fabricated success state.
- [ ] Confirm no access token is displayed, persisted or written to logs.

Local smoke test after starting the container:

```cmd
docker compose -f solohost\docker-compose.yml up -d
docker compose -f solohost\docker-compose.yml ps
docker compose -f solohost\docker-compose.yml logs --tail=50
```

Open `http://127.0.0.1:18080` on the same computer.

## Pi Developer Portal and Pi Next

- [ ] Complete developer/team registration in the official Pi Developer Web Console.
- [ ] Configure the app and verify the domain / redirect requirements requested by the portal.
- [ ] Enable Pi Sign-in and test it with the real configured Client ID and redirect URI if using that route.
- [ ] Confirm the accepted SoloHost submission path and any current PiNet requirement in the live console.
- [ ] Submit the actual SoloHost App ID; save the confirmation.

## Public demo

- [ ] Record the deployed/installed build, not a development server.
- [ ] Show Smart Forms, Evidence Packager, module discovery and the real grant/revoke storage test.
- [ ] Show Pi authentication only after a real successful owner-side test.
- [ ] State the Testnet-only diagnostic boundary accurately; do not present it as production payments.
- [ ] Keep the public video at or below 3 minutes.
- [ ] Capture genuine screenshots and save the public video URL.

## Release discipline

- Confirm the Local Preferences permission test fails closed if storage is unavailable or the grant is revoked.
- Do not publish or execute untrusted community JavaScript. The current v0.1.0 runtime is a trusted-bundle model, not a hostile-code sandbox.
- Do not claim Pi approval, PiNet issuance, production payments, or live authentication until verified in the official Pi environment.
- Do not change the public version from v0.1.0 before explicit launch approval.
