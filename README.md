# Utility Fabric

Free, modular utility infrastructure for Pi developers and the wider web. Utility Fabric combines reusable browser utilities, host-controlled permissions, Pi integration diagnostics, evidence-aware release tooling and optional local AI.

## Product layers

- **Utility Shelf:** discover and use first-party utilities.
- **Integration SDK:** typed host integration; the host explicitly imports and executes bundled code.
- **Module Registry:** versioned metadata and compatibility checks. Registry entries are not executable code.
- **Module Workspace:** local add, enable, disable and remove preferences for known catalogue entries. Workspace preferences do not fetch or execute remote code and do not grant permissions.
- **Trust & Compatibility:** deny-by-default permissions, evidence-aware release states and technical assessment.
- **Pi App Passport:** offline source-pattern preflight for common Pi integration risks.
- **Pi Sign-in:** optional Pi OAuth sign-in with CSRF state validation and identity lookup through the official Pi Platform API; access tokens are not persisted.
- **Pi Sandbox Lab:** opt-in official Pi SDK v2 Sandbox diagnostics plus a self-hosted reference backend.
- **Local AI:** optional sentence-embedding inference for semantic module discovery.

## Included utilities

- Smart Forms — schema-driven validation and conditional visibility.
- Evidence Packager — SHA-256 integrity manifests. A hash proves byte integrity only, not truth, authorship or chain of custody.
- Localization — English and Urdu strings with basic RTL support.
- Module discovery and host compatibility — deterministic metadata search and compatibility evaluation.

## Actual AI capability

The optional **On-device Semantic Discovery** panel uses a real neural sentence-embedding model: `Xenova/all-MiniLM-L6-v2` (Apache-2.0), pinned to revision `751bff37182d3f1213fa05d7196b954e230abad9`, through Transformers.js 4.3.2. It runs q8 ONNX inference in the browser and ranks module descriptions by cosine similarity.

This is AI/ML inference, **not** a generative LLM, chatbot, code generator or engineering validator. The first model/runtime download is approximately 23 MB plus assets. Model loading is opt-in; query text is embedded locally and is not sent to an inference API. The feature is English-first and may be slow or unsupported on low-memory Pi Browser devices. Core utilities work without it. See [local AI architecture](docs/local-ai.md).

## Pi Sign-in, Pi App Passport and Sandbox

The Pi Sign-in panel uses Pi's documented OAuth implicit flow. It validates the returned state, calls the official Pi Platform `/v2/me` endpoint, displays the app-specific UID and username, and discards the short-lived access token after verification. Setup requires a Pi Developer Portal OAuth Client ID, a verified app domain and the exact redirect URI shown in the UI. The feature does not create a backend session or persist identity data. See [Pi Sign-in setup](docs/pi-next-submission.md).

The Pi App Passport performs local static source-pattern assessment and exports a JSON evidence record with a SHA-256 digest. It is not Pi approval, a security certification, AST analysis or proof of runtime behavior.

The optional Pi Sandbox Lab is hidden unless the URL includes `?sandbox=1`; it loads the official SDK only after user action, initializes SDK v2 with `sandbox: true`, checks native features, requests explicit authentication consent and can run a fixed 0.001 Test Pi diagnostic payment through a developer-operated backend. It has **no Mainnet payment mode**.

The zero-dependency Node reference backend is in `server/pi-platform-backend.mjs`. It verifies access tokens with Pi `/me`, keeps `PI_API_KEY` server-side, validates ownership and Testnet payment metadata, and completes only Pi-verified transactions. It is a sandbox diagnostic, not a production commerce backend; it has no order ledger, fulfillment, refunds or Mainnet support. Remote use requires HTTPS and a configured Pi Testnet app. See [backend setup](server/README.md) and [Pi integration research](docs/pi-app-passport.md).

**Manual Pi prerequisite:** the owner must register a separate Testnet app in Pi Developer Portal, configure its Development URL and authorize the Sandbox in Pi Utilities. Repository CI cannot perform those account-level actions or prove a live Sandbox transaction.

## Module lifecycle and publishing

The v0.1.0 workspace manages local selection preferences for modules already present in the catalogue. Community publishing is contribution-based through GitHub pull requests and human review; GitHub Pages does not expose a public write API. A catalogue listing never causes remote code execution. See [module lifecycle and publishing](docs/module-lifecycle-and-publishing.md) and [secure runtime boundaries](docs/secure-runtime-boundaries.md).

## Security and trust boundaries

- Registry metadata is never treated as executable code.
- The host must explicitly bundle module code and grant declared permissions.
- The host runtime is not a sandbox for hostile JavaScript; bundled modules run with host-origin privileges.
- No arbitrary remote JavaScript loader is provided.
- Server API keys must never enter browser code or Git history.
- AI similarity never approves permissions, security, payments, releases or Pi listings.
- Automated checks and Passport results are not security certification.

## Development and tests

Requires Node.js 24 or later.

```sh
npm ci
npm test
npm run test:server
npm run build
npm run test:e2e
npm run dev
```

- Vitest covers deterministic modules and semantic-ranking primitives.
- Node's built-in test runner covers backend security and Pi API contract behavior with mocked upstream responses.
- Playwright covers dashboard interactions, Pi Sandbox UI behavior and opt-in AI loading.

## Deployment

GitHub Actions deploys GitHub Pages after a successful CI run on `main`; the deployment workflow can also be dispatched manually. GitHub Pages hosts the static frontend. A separate workflow builds and publishes the SoloHost image to GHCR after changes reach `main`. The optional Pi Sandbox reference backend must be run separately by the developer and must never be deployed as static browser code.

Live frontend: https://aiagent16051987.github.io/utility-fabric/

## Pi Next / SoloHost package

Utility Fabric is prepared for a Mainnet Pi App route through the static GitHub Pages frontend, with optional Pi Sign-in and public browsing designed for PiNet. A secondary SoloHost package is also included. The image is built from this repository with the root `Dockerfile`; a zero-dependency Node server serves the static frontend and the local Pi identity verification endpoint on container port 8080. The SoloHost package is in `solohost/`:

- `solohost/docker-compose.yml` — installs the public GHCR image on loopback port 18080.
- `solohost/config_options.yml` — no API keys or credentials are required for core functionality.
- `public/privacy.html` — public privacy policy.

After the changes are merged to `main`, GitHub Actions publishes `ghcr.io/aiagent16051987/utility-fabric:0.1.0` and a commit-specific image tag. GHCR visibility may need to be changed to Public in GitHub Packages before SoloHost can pull the image. Then validate the package with Pi's hosted SoloHost validator and install it through Pi Desktop. A successful CI build alone does not prove the SoloHost install works.

See [Pi Next submission package](docs/pi-next-submission.md).

## Version and license

Public version remains `v0.1.0` pending explicit launch approval. MIT license; see [LICENSE](LICENSE).
