# Architecture and trust boundaries

## Components
- **Utility Shelf:** browser UI for first-party utilities and module status.
- **Integration SDK:** typed host runtime. A host explicitly imports a module, registers its metadata, and grants declared permissions.
- **Module Registry:** validates versioned metadata and stores status. It does not download or execute source code.
- **Policy Engine:** checks host targets and permission allow-lists before registration.

## Trust boundaries
1. Registry metadata is untrusted input and is validated.
2. Module code is trusted only when a host application explicitly bundles it. A registry entry is not a code trust decision.
3. Permission grants are supplied by the host; the runtime rejects missing grants.
4. Network access is rejected in API v1.
5. Browser-origin restrictions and host CSP remain the host application's responsibility.

## Threats and mitigations
| Threat | Current mitigation | Residual risk |
|---|---|---|
| Malformed module metadata | Runtime manifest validation | Validation does not inspect source code |
| Permission overreach | Allow-list and host grants | A host may grant too much |
| Remote code injection | No remote loader or eval path | Bundled module code still executes with host-origin privileges |
| Registry tampering | Metadata copied on read/write | No signed registry or transparency log |
| False evidence claims | Hash limitation displayed | Hashes do not prove truth, authorship, or time |
| Dependency compromise | CI install and audit reporting | Committed lockfile and CI audit are present; no automated remediation or independent supply-chain review |

## Release states
- submitted: received, not validated.
- automated-checks-passed: CI checks passed for the referenced commit.
- reviewed: human review recorded. This is not a formal security certification.

## Non-goals for v0.1
No wallet custody, payment processing, arbitrary third-party code execution, privileged Pi operations, or automatic installation into unrelated apps.

## AI capability status

The current v0.1.0 application has no AI model or inference runtime. Its current engines are deterministic. A future local AI subsystem must be optional, model-versioned, provenance-checked, resource-bounded, evaluated against a task-specific test set, and default to no network access. The host must never describe deterministic rule checks as AI-generated reasoning.

## Optional local AI boundary

The optional semantic discovery panel uses an on-device sentence-embedding model to rank local module descriptions. It loads only after explicit user action; model/runtime artifacts are downloaded from public CDNs, while query inference remains in-browser. It is not generative AI and has no authority over permission, security, payment, release or Pi listing decisions. See [local AI design and evaluation gates](local-ai.md).
