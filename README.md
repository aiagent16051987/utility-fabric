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
