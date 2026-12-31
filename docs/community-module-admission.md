# Community module admission

## Purpose

Utility Fabric accepts community proposals through GitHub issues and pull requests. This is a reviewable, zero-hosting-cost contribution path for the v0.1.0 stage. A submission is not an installation, release, listing, security certification or Pi Network approval.

## Submission package

A module proposal must include:

1. A manifest matching the current `src/core/manifest.ts` contract.
2. Source code and an immutable commit reference.
3. A concise user problem statement, expected behaviour and failure modes.
4. A permission and data-flow explanation. Request only permissions required by the feature.
5. Reproducible tests and results, supported targets, dependency inventory and known limitations.
6. A maintainer-readable demonstration or screenshots where useful.
7. Confirmation that the submitter has rights to contribute the code and has not committed secrets or personal data.

Use the **Community module submission** issue form as the intake record. Maintainers may close incomplete submissions without adding them to the catalogue.

## Current manifest contract

The manifest is a strict object with exactly these fields:

- `id`: lowercase dotted/hyphenated identifier, max 128 characters.
- `name`: 2–80 characters.
- `version`: strict semantic version `MAJOR.MINOR.PATCH`.
- `apiVersion`: integer `1`.
- `description`: 10–500 characters.
- `targets`: one or more unique supported targets: `standard-web`, `pi-browser`, `solohost`.
- `permissions`: unique subset of `local-storage`, `clipboard-read`, `clipboard-write`.
- `networkAccess`: must be `false` under the current contract.
- `entry`: lowercase kebab-case entry identifier.

Unknown fields, remote network access, unsupported targets and undeclared permissions are rejected by the current validator. Do not assume a future API version is compatible.

## Maintainer review gates

| Gate | Required outcome |
| --- | --- |
| Intake completeness | Source, manifest, purpose, permissions and evidence supplied |
| Manifest validation | Current strict manifest validator passes |
| Source review | No secrets, unexplained obfuscation, arbitrary remote code loading or hidden data collection |
| Permission review | Every permission is necessary, documented and least-privilege |
| Test evidence | Reproducible unit and browser checks pass for claimed targets |
| Compatibility | Host API and dependency requirements are explicit |
| Documentation | User-facing behaviour, limitations and uninstall/data behaviour are clear |
| Maintainer decision | Explicit approval recorded in the pull request |

A failed or unknown gate means **hold or reject**, not implicit approval. Static scans and automated tests are supporting evidence only; they do not prove the absence of vulnerabilities.

## Runtime trust boundary

The current host uses trusted, repository-bundled code and permission gating. It is not a secure sandbox for arbitrary hostile JavaScript. Do not execute an unreviewed third-party bundle in the production host. A future untrusted-module runtime requires a separately designed isolation boundary, threat model and adversarial test programme.

## Publication workflow

1. Open the structured submission issue.
2. Maintainer triages scope and completeness.
3. Contributor opens a pull request with source, manifest, tests and evidence.
4. CI validates the repository and runs the relevant tests.
5. Maintainer reviews the diff and records an explicit decision.
6. Only an approved, merged change may be considered for a catalogue release.

At v0.1.0, there is no public write API, automatic marketplace publishing, payment settlement or remote code installer. GitHub review is the source of truth.

## Rejection and remediation

Reject or request changes for missing provenance, unsupported permissions, network access, secrets, unclear data handling, non-reproducible claims, incompatible API usage or unsafe execution patterns. Explain the specific evidence needed to reopen review.

## Versioning

The repository package version remains **0.1.0** until launch. Adding a submission process does not create a public release or imply production readiness.
