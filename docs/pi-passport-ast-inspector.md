# Pi App Passport AST Inspector

The AST Inspector is an offline, Node.js-based companion to the browser-facing Pi App Passport pattern assessment. It uses the repository's pinned TypeScript compiler parser to inspect JavaScript, TypeScript, JSX and TSX syntax trees.

## Run

```bash
npm run test:passport-ast
```

Import `analyzePiSource(source, fileName?)` from `scripts/pi-passport-ast.mjs` in Node.js tooling to obtain a structured report. The source is processed locally; the analyzer does not make network requests.

## What it detects

- Parser syntax diagnostics with line and column.
- AST call expressions for `Pi.init`, `Pi.authenticate` and `Pi.createPayment`.
- Pi Platform `/v2/me` and `/v2/payments/` URL literals in call arguments.
- Common server-key identifier names.
- Static import declarations.
- Common external navigation assignments and calls.\n- Dynamic-code execution (`eval`, `Function`, string-based timers).\n- HTML-writing sinks (`innerHTML`, `outerHTML`, `srcdoc`, `document.write`).\n- Common network request call sites and credential-like string assignments.

## Trust boundary and limitations

This is syntax-aware inspection, not a security scanner or Pi approval mechanism. It does not perform type checking, control-flow analysis, taint tracking, full secret scanning, dependency resolution, runtime testing, or proof that a backend endpoint is actually called. Computed URLs, dynamic imports, wrappers and generated code can evade these heuristics. A human reviewer must inspect the full application and run independent tests.

The 200,000-character source limit bounds parser resource use. The analyzer is deliberately kept in Node-side tooling so the TypeScript compiler is not added to the browser bundle.

## Offline CLI

Inspect one or more local source files without uploading their contents:

```bash
npm run passport:inspect -- ./src/main.ts ./server/index.mjs
```

The command prints a JSON report to standard output. It returns exit code 1 when any file has parser errors or cannot be read, and exit code 2 when no file paths are supplied. Reports contain source excerpts as evidence, so treat output as potentially sensitive and do not publish it without review.
