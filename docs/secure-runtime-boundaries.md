# Secure runtime boundaries

## v0.1.0 security model

Utility Fabric uses a trusted-bundle model. The host explicitly imports module code, registers a matching manifest and supplies host grants. Registry metadata and catalogue entries are never evaluated as code.

HostRuntime enforces:
- A module must be registered before it can be bundled.
- Bundled code's manifest must exactly match registered metadata.
- Every declared permission must be granted by the host before execution.
- Module context exposes only permissions declared by that module and granted by the host.
- The storage capability is omitted unless local-storage is both declared and granted.
- No remote entry loader, dynamic evaluation or arbitrary source execution is provided.

The dashboard includes a Local Preferences demonstration wired to HostRuntime. Its Grant/Revoke control changes the permission ledger used to construct each execution context. The storage adapter is supplied by the host and is exposed only when the module both declares `local-storage` and the user has granted it. Consent is held in memory for this demo and resets after refresh; the stored preference itself remains in browser local storage.

## Important limitation

This is not a sandbox for hostile JavaScript. A trusted bundled module still runs in the host JavaScript realm and can access ordinary web platform globals available to that realm. The capability context limits the supported SDK contract; it does not prevent malicious bundled code from bypassing the SDK and using browser globals directly.

Do not execute third-party submissions in the production host. For community modules, use source review and CI before explicit host bundle integration. A future untrusted-module runtime needs an independently audited Worker or sandboxed iframe protocol with strict message validation, origin policy, CSP, resource limits, lifecycle cancellation and browser-specific security tests.

## Permission lifecycle

Permission grants are host-owned and deny-by-default. Workspace installation is not consent. Local workspace preference storage is not a trusted permission store. A host must obtain explicit consent and pass the resulting grant set to HostRuntime. The dashboard demo does this for Local Preferences, but it does not persist the consent decision or claim protection from hostile bundled code.

## Security claims

Passport, AST inspection, cross-file consistency checks, dependency audit and automated tests are evidence inputs. None proves that a module is safe, that a Pi app is approved, or that runtime behavior is harmless.
