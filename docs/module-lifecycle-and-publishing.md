# Module lifecycle and publishing model

## Product boundary

Utility Fabric is reusable utility infrastructure for Pi applications and the wider web. The module lifecycle manages discovery-catalogue metadata and a user's local workspace selection.

## Current v0.1.0 lifecycle

The browser UI supports local workspace preference transitions:

- Add to workspace records that a catalogue module is selected.
- Enable and Disable change the local workspace preference.
- Remove clears the module from the local workspace selection.

Preferences use browser local storage on a best-effort basis, with in-memory fallback when storage is blocked. Persisted state is untrusted user preference data and is validated on load.

These transitions do not download remote code, execute third-party code, grant host permissions, or imply security approval. The host runtime continues to execute only modules explicitly bundled by the host application and registered against matching manifests.

## Third-party publishing workflow

GitHub Pages is a static host and does not provide a secure write API or trusted package execution environment. For the zero-cost v0.1.0 architecture, third-party module publication is contribution-based:

1. Developer creates a module using the SDK and strict manifest schema.
2. Developer submits source, manifest, tests and evidence in a GitHub pull request.
3. CI validates manifest shape, dependency metadata, tests, build and security audit.
4. Passport and source inspection findings are reviewed as advisory evidence, not security certification.
5. A human maintainer reviews source, permissions, provenance and test results.
6. Maintainer merges an approved catalogue contribution.
7. GitHub Pages publishes catalogue metadata through the normal deployment workflow.
8. A host application may explicitly bundle a reviewed module in a later release.

A public catalogue entry is not a remotely executable package. This prevents a compromised catalogue or malicious listing from silently gaining host-origin execution privileges.

## Runtime trust boundary

The v0.1.0 host runtime is capability-restricted but is not a hostile-code sandbox. Modules must be trusted and bundled by the host. A true third-party execution sandbox requires a separately audited Worker or sandboxed iframe protocol, message schema, resource limits, CSP policy and browser compatibility testing; it must not be represented as secure until independently validated.

The host runtime exposes only permissions declared by a module and granted by the host. Storage is omitted unless local-storage is both declared and granted. This is a capability boundary within the trusted bundled-code model, not isolation against malicious code already executing in the host realm.

## Out of scope for v0.1.0

- Arbitrary remote JavaScript loading or automatic execution.
- A hosted central publishing API or database.
- Wallet custody, automatic Pi payment processing or Mainnet commerce.
- Claims of Pi Network approval or security certification.
- Executing untrusted community code in the host page.

## Acceptance tests

- Unknown module IDs cannot be managed.
- Enable and Disable require the module to be installed in the workspace.
- Corrupt, unsupported and unknown local preference records are ignored.
- Workspace state is not treated as permission authorization.
- Module execution receives only explicitly declared and host-granted capabilities.
- Registry metadata never becomes executable code.
