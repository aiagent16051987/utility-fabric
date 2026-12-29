import test from "node:test";
import assert from "node:assert/strict";
import { analyzePiSource } from "../scripts/pi-passport-ast.mjs";

test("recognizes Pi calls using syntax nodes, not comments or string contents", () => {
  const report = analyzePiSource(`
    // Pi.authenticate() is only a comment
    const note = "Pi.createPayment(fake)";
    Pi.init({ version: "2.0" });
    Pi.authenticate(["username"]);
    Pi.createPayment({ amount: 1 });
  `);
  const status = id => report.findings.find(item => item.id === id)?.status;
  assert.equal(status("syntax-validity"), "observed");
  assert.equal(status("sdk-initialized"), "observed");
  assert.equal(status("pi-auth"), "observed");
  assert.equal(status("pi-payment"), "observed");
});

test("does not treat comments or strings as executable calls", () => {
  const report = analyzePiSource('// Pi.init()\nconst sample = "Pi.authenticate()";');
  assert.equal(report.findings.find(item => item.id === "sdk-initialized")?.status, "missing");
  assert.equal(report.findings.find(item => item.id === "pi-auth")?.status, "missing");
});

test("reports syntax diagnostics with line and column", () => {
  const report = analyzePiSource("function broken( {");
  const finding = report.findings.find(item => item.id === "syntax-validity");
  assert.equal(finding?.status, "missing");
  assert.ok(finding?.diagnostics?.length);
  assert.ok(finding.diagnostics[0].line >= 1);
});

test("enumerates import declarations and Pi endpoint literals", () => {
  const report = analyzePiSource(`
    import { x } from "sample-package";
    fetch("https://api.minepi.com/v2/me");
    fetch("https://api.minepi.com/v2/payments/123/approve");
  `);
  assert.deepEqual(report.findings.find(item => item.id === "imports")?.modules, ["sample-package"]);
  assert.deepEqual(report.findings.find(item => item.id === "pi-endpoints")?.endpointKinds, [
    "pi-user-verification-endpoint", "pi-platform-payment-endpoint"
  ]);
});

test("flags key identifiers and navigation assignments", () => {
  const report = analyzePiSource("const PI_API_KEY = 'x'; window.location.href = 'https://outside.example';");
  assert.equal(report.findings.find(item => item.id === "server-key-identifiers")?.status, "review-required");
  assert.equal(report.findings.find(item => item.id === "external-navigation")?.status, "review-required");
});

test("enforces source and filename bounds", () => {
  assert.throws(() => analyzePiSource("x".repeat(200_001)), /200,000/);
  assert.throws(() => analyzePiSource("x", "" ), /File name/);
});

test("supports TSX parser mode", () => {
  const report = analyzePiSource("const App = () => <div />;", "App.tsx");
  assert.equal(report.syntaxValid, true);
});

test("flags dynamic code execution and HTML injection sinks", () => {
  const report = analyzePiSource(`
    eval(userInput);
    const generated = new Function("return 1");
    import("./late-module.js");
    setTimeout("runUntrusted()", 100);
    element.innerHTML = userInput;
    document.write(userInput);
  `);
  const status = id => report.findings.find(item => item.id === id)?.status;
  assert.equal(status("dynamic-code-execution"), "review-required");
  assert.equal(status("html-injection-sinks"), "review-required");
});

test("enumerates network calls and flags literal credential assignments", () => {
  const report = analyzePiSource(`
    const PI_API_KEY = "replace-me";
    fetch("/api/profile");
    axios.post("/api/payment", payload);
  `);
  const get = id => report.findings.find(item => item.id === id);
  assert.equal(get("network-requests")?.status, "review-required");
  assert.equal(get("network-requests")?.count, 2);
  assert.equal(get("hardcoded-credential-values")?.status, "review-required");
});

test("does not flag inert examples inside comments or strings as executable sinks", () => {
  const report = analyzePiSource(`// eval(userInput); element.innerHTML = value;
    const sample = "fetch('/outside')";
  `);
  const status = id => report.findings.find(item => item.id === id)?.status;
  assert.equal(status("dynamic-code-execution"), "observed");
  assert.equal(status("html-injection-sinks"), "observed");
  assert.equal(status("network-requests"), "not-applicable");
});
