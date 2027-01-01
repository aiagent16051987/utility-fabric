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
- Local Preferences — host-storage access through an explicitly granted `local-storage` capability.
- Localization — English and Urdu strings with basic RTL support.
- Module discovery and host compatibility — deterministic metadata search and compatibility evaluation.

## Actual AI capability

The optional **On-device Semantic Discovery** panel uses a real neural sentence-embedding model: `Xenova/all-MiniLM-L6-v2` (Apache-2.0), pinned to revision `751bff37182d3f1213fa05d7196b954e230abad9`, through Transformers.js 4.3.2. It runs q8 ONNX inference in the browser and ranks module descriptions by cosine similarity.

This is AI/ML inference, **not** a generative LLM, chatbot, code generator or engineering validator. The first model/runtime download is approximately 23 MB plus assets. Model loading is opt-in; query text is embedded locally and is not sent to an inference API. The feature is English-first and may be slow or unsupported on low-memory Pi Browser devices. Core utilities work without it. See [local AI architecture](docs/local-ai.md).

## Pi authentication, Pi App Passport and Sandbox

The default Pi Browser panel initializes the official Pi SDK v2 with `sandbox:false` and requests only the `username` scope. In the SoloHost image, the short-lived access token is sent to the same-origin Node endpoint `POST /api/auth/verify`, which verifies it with Pi Platform `GET /v2/me` and returns only the UID and username. The token is never persisted, and no application session or privileged server action is created. On static GitHub Pages, the panel falls back to direct Pi `/me` identity verification for display only.

For standard browsers and PiNet visitors, the separate **Pi Sign-in** panel uses Pi's documented OAuth implicit flow, validates one-time state, clears the callback fragment and verifies identity through the official Pi Platform API. It requests only username and does not persist the access token. Public browsing does not require authentication.

The Pi App Passport performs local static source-pattern assessment and exports a JSON evidence record with a SHA-256 digest. It is not Pi approval, a security certification, AST analysis or proof of runtime behavior.

The optional Pi Sandbox Lab is hidden unless the URL includes `?sandbox=1`; it loads the official SDK only after user action, initializes SDK v2 with `sandbox: true`, checks native features, requests explicit authentication consent and can run a fixed 0.001 Test Pi diagnostic payment through a developer-operated backend. It has **no Mainnet payment mode**.

The SoloHost image bundles a zero-dependency Node server that serves the static frontend and verifies Pi Mainnet identity tokens locally. The separate reference backend in `server/pi-platform-backend.mjs` is still a Testnet-only payment diagnostic; it keeps `PI_API_KEY` server-side and has no order ledger, fulfillment, refunds or Mainnet payment support. See [backend setup](server/README.md) and [Pi integration research](docs/pi-app-passport.md).

**Manual Pi prerequisite:** the owner must register/configure the Pi app in Developer Portal and test authentication in Pi Browser. Repository CI cannot perform account-level setup, Pi KYC, PiNet listing or a live Pi account consent flow.

## Module lifecycle and publishing

The v0.1.0 workspace manages local selection preferences for modules already present in the catalogue. The bundled Local Preferences utility demonstrates actual HostRuntime permission enforcement: storage access is denied until the user grants `local-storage`, and subsequent executions are denied after revocation. Community publishing is contribution-based through GitHub pull requests and human review; GitHub Pages does not expose a public write API. A catalogue listing never causes remote code execution. See [module lifecycle and publishing](docs/module-lifecycle-and-publishing.md) and [secure runtime boundaries](docs/secure-runtime-boundaries.md).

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

GitHub Actions deploys GitHub Pages after a successful CI run on `main`; the deployment workflow can also be dispatched manually. GitHub Pages hosts the static frontend. A separate workflow builds and publishes the SoloHost image to GHCR after changes reach `main`. The SoloHost image includes its own local identity-verification endpoint; the separate Testnet payment diagnostic backend must be run independently and must never be deployed as static browser code.

Live frontend: https://aiagent16051987.github.io/utility-fabric/

## Pi Next / SoloHost package

Utility Fabric's primary Pi Next package is the SoloHost route: the installable image includes the static workspace and a local Pi Mainnet identity-verification API, with no paid server or API key. The GitHub Pages site remains a public preview and supports optional Pi Sign-in for standard browsers. A separate Mainnet Ecosystem/PiNet listing still requires Pi-side approval and domain configuration. The image is built from this repository with the root `Dockerfile`; a zero-dependency Node server serves the static frontend and the local Pi identity verification endpoint on container port 8080. The SoloHost package is in `solohost/`:

- `solohost/docker-compose.yml` — installs the public GHCR image on loopback port 18080.
- `solohost/config_options.yml` — no API keys or credentials are required for core functionality.
- `public/privacy.html` — public privacy policy.

After the changes are merged to `main`, GitHub Actions publishes `ghcr.io/aiagent16051987/utility-fabric:0.1.0` and a commit-specific image tag. GHCR visibility may need to be changed to Public in GitHub Packages before SoloHost can pull the image. Then validate the package with Pi's hosted SoloHost validator and install it through Pi Desktop. A successful CI build alone does not prove the SoloHost install works.

See [Pi Next submission package](docs/pi-next-submission.md).

## Version and license

Public version remains `v0.1.0` pending explicit launch approval. MIT license; see [LICENSE](LICENSE).
