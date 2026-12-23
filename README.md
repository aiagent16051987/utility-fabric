# Utility Fabric

An open, free, modular utility infrastructure for Pi applications and the web.

Utility Fabric is designed around four layers:

- **Utility Shelf** — discover and use supported utilities.
- **Integration SDK** — explicit host-app integration through typed interfaces.
- **Module Registry** — versioned manifests and metadata; community modules are not executed by the registry.
- **Trust & Compatibility Engine** — permission checks, compatibility profiles, and evidence-aware release states.

## Initial modules

- Smart Forms: schema-driven form validation and conditional fields.
- Evidence Packager: SHA-256 integrity manifests for supplied artifacts. A hash proves byte integrity only; it does not prove truth, authorship, or chain of custody.
- Localization: English and Urdu strings with basic RTL support.

## Host integration SDK\n\nThe typed host runtime executes only module objects that the host application explicitly imports and registers. Registry metadata is not executable code. A host must grant each declared permission; API v1 rejects network-enabled manifests. This is an integration boundary, not a sandbox for hostile JavaScript.\n\n## Security model

- Deny-by-default permissions and explicit host-app consent.
- No arbitrary remote JavaScript execution in host applications.
- Typed interfaces, versioned manifests, and compatibility checks.
- Automated checks are not a security certification. Modules should be labelled as submitted, automated checks passed, or reviewed according to the evidence actually available.

## AI status

There is no AI model, LLM, agent, neural network, or on-device inference runtime in v0.1.0. Current discovery, compatibility, evidence and release workflows are deterministic engineering software, not AI. An actual AI capability must be delivered as a separately testable local-inference subsystem with a named model, licence and provenance, hardware/resource requirements, prompt/data boundaries, evaluation set, and an explicit no-network mode. No paid API or hidden remote inference is used or implied.

## Current scope and limitations

This repository is an early web-based foundation. It does not currently claim Pi SDK authentication, Pi payments, Pi Mainnet listing, production security certification, or execution of third-party modules. Pi-specific integration must use the official SDK and server-side verification where required.

## GitHub Pages deployment

The deployment workflow is intentionally manual. Before running it:
1. Open **Settings → Pages**.
2. Set **Build and deployment → Source** to **GitHub Actions**.
3. Open **Actions → Deploy to GitHub Pages → Run workflow** on the `main` branch.

The expected project URL is `https://aiagent16051987.github.io/utility-fabric/` after GitHub reports a successful deployment. A successful CI build alone does not mean the Pages site is deployed.

## Development

```bash
npm ci
npm test
npm run build
npm run dev
```

See [SECURITY.md](SECURITY.md) and [CONTRIBUTING.md](CONTRIBUTING.md) before proposing modules.

## License

MIT. See [LICENSE](LICENSE).


## Engineering progress (pre-launch; public version remains v0.1.0)

- **Module discovery:** deterministic local search across module ID, name and description, with host-target and status filters.
- **Compatibility engine:** evaluates declared host target, API version, permission allowlist and network policy. A positive result is metadata compatibility only, not a security certification.
- **Permission manager:** deny-by-default grant, deny and revoke decisions. The reference manager is in-memory; host apps must own consent UX and secure persistence.
- **Developer SDK example:** see [developer integration](docs/developer-integration.md) and [example host integration](examples/host-integration/main.ts).
- **Browser regression tests:** Playwright checks dashboard rendering, discovery, compatibility display, permission grant/revoke, form validation and evidence hashing. See [browser testing](docs/browser-testing.md).

The registry does not load remote code. Host applications must explicitly bundle reviewed module implementations. Bundled JavaScript runs with host-origin privileges; the SDK is not a sandbox for hostile code.

## Pi App Passport (new engineering preview)

Utility Fabric now includes an offline Pi App Passport assessment preview. Developers can provide app metadata plus frontend/backend source snippets to check common Pi SDK, authentication, payment-handshake, HTTPS, privacy URL and client-side secret patterns. The tool exports a reproducible JSON assessment with a SHA-256 payload digest.

This is a static source-pattern checker, **not** a Pi approval, security certification, runtime test, or guarantee of Mainnet listing. "Pattern observed" is not proof that a flow works. Pasted source is processed in the browser and is not uploaded by this feature. Never paste credentials or personal data.

See [Pi App Passport research and trust model](docs/pi-app-passport.md). The current implementation is an MVP; AST analysis, executable Sandbox adapters, Pi Browser device testing and signed attestations remain future work.

## Pi Sandbox integration lab

The dashboard includes an opt-in Pi SDK v2 Sandbox diagnostic panel. It loads the official SDK only after user action, checks native features, requests username/payments consent, verifies the returned access token through a developer-operated backend, and can run a fixed 0.001 Test Pi diagnostic payment. It has no Mainnet payment mode.

A zero-dependency Node reference backend lives in `server/pi-platform-backend.mjs`. See [Pi App Passport research and Sandbox harness documentation](docs/pi-app-passport.md). The backend must run with a server-only `PI_API_KEY`, exact `APP_ORIGIN`, and HTTPS when accessed remotely. The example is a sandbox diagnostic, not a production commerce backend.

Tests:
- `npm test` — Vitest unit tests.
- `npm run test:server` — Node security/contract tests for the reference backend.
- `npm run test:e2e` — Playwright browser regression suite.

## On-device AI

Utility Fabric now includes an optional neural semantic-discovery feature using Transformers.js 4.3.2 and the Apache-2.0 `Xenova/all-MiniLM-L6-v2` sentence-embedding model, pinned to model revision `751bff37182d3f1213fa05d7196b954e230abad9`. It runs quantized q8 inference in the browser and ranks local module descriptions by cosine similarity. It is not a generative chatbot, does not write code, and does not verify engineering correctness. Model weights/runtime are fetched only after the user opts in; query text is processed locally and is not sent to an inference API. The first model download is approximately 23 MB plus runtime assets. English-first matching is expected; low-memory Pi Browser devices may be slow or unsupported.
