import ts from "typescript";

const MAX_SOURCE_LENGTH = 200_000;
const MAX_FILENAME_LENGTH = 240;

function locationOf(sourceFile, node) {
  const point = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile));
  return { line: point.line + 1, column: point.character + 1 };
}

function evidenceFor(sourceFile, node) {
  const { line, column } = locationOf(sourceFile, node);
  const text = node.getText(sourceFile).replace(/\s+/g, " ").slice(0, 220);
  return { line, column, text };
}

function propertyPath(node) {
  if (ts.isIdentifier(node)) return node.text;
  if (ts.isPropertyAccessExpression(node)) {
    const left = propertyPath(node.expression);
    return left ? left + "." + node.name.text : node.name.text;
  }
  if (ts.isElementAccessExpression(node) && ts.isStringLiteralLike(node.argumentExpression)) {
    const left = propertyPath(node.expression);
    return left ? left + "." + node.argumentExpression.text : node.argumentExpression.text;
  }
  return "";
}

function collectStringLiterals(node, output = []) {
  if (ts.isStringLiteralLike(node) || ts.isNoSubstitutionTemplateLiteral(node)) output.push(node.text);
  node.forEachChild(child => collectStringLiterals(child, output));
  return output;
}

/**
 * Syntax-aware, offline inspection. Findings describe source constructs only;
 * they do not establish runtime behavior, security, or Pi policy compliance.
 */
export function analyzePiSource(source, fileName = "submitted.ts") {
  if (typeof source !== "string") throw new TypeError("Source must be text.");
  if (source.length > MAX_SOURCE_LENGTH) throw new RangeError("Source exceeds 200,000 characters.");
  if (typeof fileName !== "string" || !fileName.trim() || fileName.length > MAX_FILENAME_LENGTH) {
    throw new TypeError("File name must be non-empty text of at most 240 characters.");
  }

  const extension = fileName.toLowerCase();
  const scriptKind = extension.endsWith(".tsx") ? ts.ScriptKind.TSX
    : extension.endsWith(".jsx") ? ts.ScriptKind.JSX
    : extension.endsWith(".js") || extension.endsWith(".mjs") || extension.endsWith(".cjs") ? ts.ScriptKind.JS
    : ts.ScriptKind.TS;
  const sourceFile = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, scriptKind);
  const findings = [];
  const calls = [];
  const imports = [];
  const secrets = [];
  const redirects = [];
  const endpoints = [];
  const dynamicExecution = [];
  const htmlSinks = [];
  const networkCalls = [];
  const credentialAssignments = [];
  const syntaxErrors = (sourceFile.parseDiagnostics ?? []).map(diagnostic => {
    const point = diagnostic.start ?? 0;
    const loc = sourceFile.getLineAndCharacterOfPosition(point);
    return {
      message: ts.flattenDiagnosticMessageText(diagnostic.messageText, " "),
      line: loc.line + 1,
      column: loc.character + 1
    };
  });

  function visit(node) {
    if (ts.isCallExpression(node)) {
      const path = propertyPath(node.expression);
      calls.push({ path, node });
      const literals = node.arguments.flatMap(argument => collectStringLiterals(argument));
      if (literals.some(value => value.toLowerCase().includes("https://api.minepi.com/v2/me"))) {
        endpoints.push({ kind: "pi-user-verification-endpoint", node });
      }
      if (literals.some(value => value.toLowerCase().includes("https://api.minepi.com/v2/payments/"))) {
        endpoints.push({ kind: "pi-platform-payment-endpoint", node });
      }
      if (path === "window.open" || path === "location.assign" || path === "window.location.assign") {
        redirects.push(node);
      }
      if (path === "eval" || path === "Function" || path === "globalThis.eval" || path === "window.eval") dynamicExecution.push(node);
      if (node.expression.kind === ts.SyntaxKind.ImportKeyword) dynamicExecution.push(node);
      if (path === "document.write" || path === "document.writeln") htmlSinks.push(node);
      if (path === "fetch" || path === "XMLHttpRequest.open" || /^axios\.(?:get|post|put|patch|delete|request)$/.test(path)) networkCalls.push(node);
      if ((path === "setTimeout" || path === "setInterval") && node.arguments[0] &&
          (ts.isStringLiteralLike(node.arguments[0]) || ts.isNoSubstitutionTemplateLiteral(node.arguments[0]))) dynamicExecution.push(node);
    }
    if (ts.isNewExpression(node) && propertyPath(node.expression) === "Function") dynamicExecution.push(node);
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) &&
        /(?:API_KEY|ACCESS_TOKEN|AUTH_TOKEN|PASSWORD|CLIENT_SECRET)$/i.test(node.name.text) &&
        node.initializer && (ts.isStringLiteralLike(node.initializer) || ts.isNoSubstitutionTemplateLiteral(node.initializer))) {
      credentialAssignments.push(node);
    }
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      imports.push({ module: node.moduleSpecifier.text, node });
    }
    if (ts.isIdentifier(node) && /^(?:PI|SERVER)_API_KEY$|^(?:pi|server)ApiKey$/i.test(node.text)) {
      secrets.push(node);
    }
    if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.EqualsToken) {
      const path = propertyPath(node.left);
      if (path === "location.href" || path === "window.location.href") redirects.push(node);
      if (/(?:^|\.)(?:innerHTML|outerHTML)$/.test(path) || path.endsWith(".srcdoc")) htmlSinks.push(node);
      if (/(?:API_KEY|ACCESS_TOKEN|AUTH_TOKEN|PASSWORD|CLIENT_SECRET)$/i.test(path) &&
          (ts.isStringLiteralLike(node.right) || ts.isNoSubstitutionTemplateLiteral(node.right))) credentialAssignments.push(node);
    }
    ts.forEachChild(node, visit);
  }
  visit(sourceFile);

  const callFinding = (id, title, path, detail) => {
    const match = calls.find(item => item.path === path);
    findings.push({
      id, title, status: match ? "observed" : "missing",
      detail, evidence: match ? evidenceFor(sourceFile, match.node) : undefined
    });
  };

  findings.push({
    id: "syntax-validity",
    title: "JavaScript / TypeScript syntax",
    status: syntaxErrors.length ? "missing" : "observed",
    detail: syntaxErrors.length ? "Parser reported syntax diagnostics; resolve them before relying on other findings." : "No parser syntax diagnostics were found. Type checking and runtime execution were not performed.",
    evidence: syntaxErrors[0] ? { line: syntaxErrors[0].line, column: syntaxErrors[0].column, text: syntaxErrors[0].message } : undefined,
    diagnostics: syntaxErrors
  });
  callFinding("sdk-initialized", "Pi SDK initialization call", "Pi.init", "AST call-expression match; initialization order and success are not verified.");
  callFinding("pi-auth", "Pi authentication call", "Pi.authenticate", "AST call-expression match; backend token verification is assessed separately.");
  callFinding("pi-payment", "Pi payment creation call", "Pi.createPayment", "AST call-expression match; callbacks and payment settlement are not verified.");
  findings.push({
    id: "pi-endpoints",
    title: "Pi Platform endpoint references",
    status: endpoints.length ? "observed" : "review-required",
    detail: endpoints.length ? "Pi Platform endpoint string literals were found inside call expressions; request semantics and response validation are not verified." : "No recognized Pi Platform endpoint literal was found in call arguments; inspect wrappers and computed URLs.",
    evidence: endpoints[0] ? evidenceFor(sourceFile, endpoints[0].node) : undefined,
    endpointKinds: [...new Set(endpoints.map(item => item.kind))]
  });
  findings.push({
    id: "server-key-identifiers",
    title: "Potential server-key identifiers",
    status: secrets.length ? "review-required" : "observed",
    detail: secrets.length ? "Potential server-key identifier found. Inspect scope and rotate any credential exposed to clients." : "No matching common key identifier was found; this is not secret scanning.",
    evidence: secrets[0] ? evidenceFor(sourceFile, secrets[0]) : undefined
  });
  findings.push({
    id: "imports",
    title: "Static imports",
    status: imports.length ? "observed" : "not-applicable",
    detail: imports.length ? "Static import declarations were enumerated. Dependency resolution and package integrity were not checked." : "No static import declarations were found.",
    modules: imports.map(item => item.module)
  });
  findings.push({
    id: "dynamic-code-execution",
    title: "Dynamic code execution",
    status: dynamicExecution.length ? "review-required" : "observed",
    detail: dynamicExecution.length ? "Dynamic code execution or string-based timer detected; inspect untrusted-input reachability." : "No supported dynamic-code execution construct was detected.",
    evidence: dynamicExecution[0] ? evidenceFor(sourceFile, dynamicExecution[0]) : undefined
  });
  findings.push({
    id: "html-injection-sinks",
    title: "HTML injection sinks",
    status: htmlSinks.length ? "review-required" : "observed",
    detail: htmlSinks.length ? "HTML-writing sink detected; verify sanitization and trust of assigned content." : "No supported HTML-writing sink was detected.",
    evidence: htmlSinks[0] ? evidenceFor(sourceFile, htmlSinks[0]) : undefined
  });
  findings.push({
    id: "network-requests",
    title: "Network request call sites",
    status: networkCalls.length ? "review-required" : "not-applicable",
    detail: networkCalls.length ? "Network call site found. Review destination allowlists, authentication, response validation and data minimization." : "No supported network request call site was detected.",
    evidence: networkCalls[0] ? evidenceFor(sourceFile, networkCalls[0]) : undefined,
    count: networkCalls.length
  });
  findings.push({
    id: "hardcoded-credential-values",
    title: "Potential hardcoded credential values",
    status: credentialAssignments.length ? "review-required" : "observed",
    detail: credentialAssignments.length ? "A credential-like identifier is assigned a string literal. Confirm it is not a real credential and rotate if exposed." : "No supported credential-like string assignment was detected; this is not comprehensive secret scanning.",
    evidence: credentialAssignments[0] ? evidenceFor(sourceFile, credentialAssignments[0]) : undefined,
    count: credentialAssignments.length
  });
  findings.push({
    id: "external-navigation",
    title: "External navigation constructs",
    status: redirects.length ? "review-required" : "observed",
    detail: redirects.length ? "Navigation or location assignment construct detected; inspect destination validation and user intent." : "No supported navigation construct was detected; computed navigation may be missed.",
    evidence: redirects[0] ? evidenceFor(sourceFile, redirects[0]) : undefined
  });

  return {
    analyzer: "Utility Fabric Pi Passport AST Inspector",
    analyzerVersion: "0.1.0",
    fileName,
    sourceLength: source.length,
    syntaxValid: syntaxErrors.length === 0,
    findings,
    limitations: [
      "Offline syntax-tree inspection only; no type checking, data-flow or taint analysis.",
      "Computed property names, dynamic imports, generated code and runtime behavior may not be fully represented.",
      "No dependency vulnerability scan, comprehensive secret entropy scan, or Pi policy certification is performed.",
      "Network call-site detection is heuristic and does not establish request destinations or data exfiltration.",
      "Findings require human review and independent runtime tests."
    ]
  };
}
