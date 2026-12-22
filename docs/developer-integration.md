# Developer integration

Utility Fabric is an opt-in integration framework, not a remote-code plugin loader.

## Install / import

This repository currently exposes a source-level TypeScript SDK example. Until a versioned package is published, clone the repository and import the SDK from source. Do not assume a stable npm package exists.

## Minimal host integration

See [examples/host-integration/main.ts](../examples/host-integration/main.ts).

1. Define a host profile and allow only permissions your application can safely provide.
2. Register validated module metadata in `ModuleRegistry`.
3. Ask the user for each permission at the moment it is needed. The example defaults to denied.
4. Explicitly import/bundle module implementation code into the host.
5. Register that implementation with `HostRuntime` and execute it by its registered ID.
6. Handle failures and expose a revoke control in the host UI.

## Security boundary

- Registry metadata does not download or execute code.
- No dynamic import from a manifest, remote script, `eval`, or arbitrary network access is provided.
- The bundled module manifest must exactly match the registered metadata, including targets and permissions.
- The runtime exposes a read-only permission-set facade to module code; module code cannot add or revoke host grants through that interface.
- A bundled module still runs with the privileges of the host JavaScript realm. This SDK is not a sandbox for hostile code.
- The in-memory PermissionManager is a reference policy helper, not durable consent storage. The host owns persistence, identity, UX, and audit retention.
- A permission grant is not a security review. Review source, dependencies, and release provenance before bundling.

## Compatibility

Use `checkCompatibility(manifest, hostProfile)` before offering an integration. A compatible report means only that declared target, API version, permissions, and network policy match the supplied host profile. It does not prove browser correctness or security.
