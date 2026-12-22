# Discovery, compatibility and permissions

## Discovery

`discoverModules` performs deterministic local search over registered metadata by module ID, name, and description. It supports optional host-target and release-status filters. Search does not fetch external code or treat a registry entry as executable.

## Compatibility

`checkCompatibility` evaluates four declared constraints: host target, module API version, host permission allowlist, and network policy. The result is advisory metadata validation, not runtime certification.

## Permission lifecycle

`PermissionManager` is deny-by-default and records every explicit grant, deny, and revoke decision in an append-only in-memory audit log with a monotonic sequence number. `snapshot()` returns the current decision per permission; `auditLog()` returns the full decision history as defensive copies. A host application must connect a real consent UI to these decisions and persist/export the audit log securely if persistence is required. The in-memory log is lost when the page or process ends; it is not tamper-proof or a durable compliance record. Do not infer consent from a module being installed or listed.

## Manifest validation

Manifests use a strict allowlisted schema. Unknown properties, unsupported API versions, network access in API v1, duplicate targets or permissions, malformed semantic versions, and unsafe entry identifiers are rejected before registration.

## Trust status

- `submitted`: metadata accepted for evaluation.
- `automated-checks-passed`: configured automated checks passed.
- `reviewed`: human review recorded by the registry publisher.

None of these states alone means a module is safe or independently certified.
