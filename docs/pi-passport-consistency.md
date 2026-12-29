# Pi Passport cross-file consistency

This offline Node.js companion checks whether supplied frontend and backend source files contain matching integration signals. It is designed to reduce a specific class of false confidence: finding a frontend Pi SDK call does not establish that its backend routes and Pi Platform operations exist.

## API

Import `analyzePiProject` from `scripts/pi-passport-consistency.mjs`:

```js
const report = analyzePiProject({
  frontendFiles: [{ fileName: "src/app.ts", source: frontendText }],
  backendFiles: [{ fileName: "server/index.mjs", source: backendText }],
  declaredScopes: ["username", "payments"]
});
```

Each file is supplied explicitly. Source is processed locally and is not uploaded. Maximums are 40 files per side and 1,000,000 combined source characters. Reports include short source excerpts; treat them as potentially sensitive.

## Checks

- Pi payment creation requires both frontend server approval and completion callback names.
- Frontend payment flows are compared with backend approval and completion route declarations.
- Backend source is checked for Pi Platform v2 payment approval/completion path patterns.
- Pi authentication is compared with a backend identity-verification route, a Pi `/me` request and Bearer-token forwarding.
- Optional declared authentication scopes are compared with frontend source.
- All supplied files are parsed for syntax diagnostics.

## Trust boundary

A `consistent` result means only that supported source patterns were found across the supplied files. It does not establish route reachability, control flow, payment ownership, transaction verification, safe fulfillment, runtime configuration, or production security. Framework aliases, computed paths, wrappers and generated code can be missed. Human review and independent Pi Browser/Testnet end-to-end tests remain mandatory.
