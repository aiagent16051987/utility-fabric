import { analyzePiSource } from "./pi-passport-ast.mjs";

const MAX_FILES = 40;
const MAX_TOTAL_SOURCE = 1_000_000;
const ROUTES = {
  auth: "/api/auth/verify",
  approve: "/api/payments/approve",
  complete: "/api/payments/complete"
};

function validateFiles(files, label) {
  if (!Array.isArray(files) || files.length > MAX_FILES) throw new TypeError(label + " must be an array of at most 40 files.");
  let total = 0;
  for (const file of files) {
    if (!file || typeof file.fileName !== "string" || typeof file.source !== "string") {
      throw new TypeError(label + " entries require fileName and source text.");
    }
    total += file.source.length;
  }
  return total;
}
function evidence(files, pattern) {
  for (const file of files) {
    const lines = file.source.split(/\r?\n/);
    const index = lines.findIndex(line => { pattern.lastIndex = 0; return pattern.test(line); });
    if (index >= 0) return { fileName: file.fileName, line: index + 1, text: lines[index].trim().slice(0, 220) };
  }
  return undefined;
}
function result(id, title, status, detail, proof) {
  return proof ? { id, title, status, detail, evidence: proof } : { id, title, status, detail };
}

/**
 * Cross-file static consistency checks. This does not execute the app, resolve
 * arbitrary routing frameworks, prove control flow, or establish payment safety.
 */
export function analyzePiProject({ frontendFiles, backendFiles, declaredScopes = [] } = {}) {
  const total = validateFiles(frontendFiles, "frontendFiles") + validateFiles(backendFiles, "backendFiles");
  if (total > MAX_TOTAL_SOURCE) throw new RangeError("Combined project source exceeds 1,000,000 characters.");
  if (!Array.isArray(declaredScopes) || declaredScopes.some(x => typeof x !== "string" || x.length > 80)) {
    throw new TypeError("declaredScopes must be an array of short strings.");
  }
  const front = frontendFiles.map(x => x.source).join("\n");
  const back = backendFiles.map(x => x.source).join("\n");
  const findings = [];
  const payment = /(?:window\s*\.\s*)?Pi\s*\.\s*createPayment\s*\(/.test(front);
  const auth = /(?:window\s*\.\s*)?Pi\s*\.\s*authenticate\s*\(/.test(front);
  const callbacks = /onReadyForServerApproval/.test(front) && /onReadyForServerCompletion/.test(front);
  const route = path =>
    back.includes('pathname === "' + path + '"') ||
    back.includes("pathname === '" + path + "'") ||
    back.includes('app.post("' + path + '"') ||
    back.includes("app.post('" + path + "')") ||
    back.includes('app.route("' + path + '"') ||
    back.includes("app.route('" + path + "')");
  const platformBase = back.includes("https://api.minepi.com/v2");
  const platformApprove = platformBase && back.includes("/payments/") && back.includes("/approve");
  const platformComplete = platformBase && back.includes("/payments/") && back.includes("/complete");
  const platformMe = platformBase && back.includes("/me");
  const bearerToken = /Bearer\s*\+|Bearer\s*\$\{|Authorization\s*:\s*["']Bearer/i.test(back);

  if (payment) {
    findings.push(result("payment-callback-pair", "Frontend payment lifecycle callbacks",
      callbacks ? "consistent" : "inconsistent",
      callbacks ? "Both server approval and completion callback names are present. Callback reachability and argument correctness are not proven." :
        "Pi.createPayment is present but one or both server lifecycle callbacks are absent.",
      evidence(frontendFiles, /onReadyForServerApproval|onReadyForServerCompletion/)));
    for (const [key, label] of [["approve", "Backend approval route"], ["complete", "Backend completion route"]]) {
      const ok = route(ROUTES[key]);
      findings.push(result("route-" + key, label, ok ? "consistent" : "inconsistent",
        ok ? "Matching backend route declaration found. Route authorization and runtime reachability are not proven." :
          "Frontend payment flow requires a backend route that was not found in supplied backend files.",
        evidence(backendFiles, new RegExp(ROUTES[key].replaceAll("/", "\\/")))));
    }
    findings.push(result("upstream-approve", "Pi Platform approval operation", platformApprove ? "consistent" : "review-required",
      platformApprove ? "Pi Platform v2 host and payment approval path patterns were found. Correct identifiers, credentials and response handling still require review." :
        "Could not establish a Pi Platform approval call from supplied backend source.",
      evidence(backendFiles, /\/approve/)));
    findings.push(result("upstream-complete", "Pi Platform completion operation", platformComplete ? "consistent" : "review-required",
      platformComplete ? "Pi Platform v2 host and payment completion path patterns were found. Transaction verification and completion semantics still require runtime review." :
        "Could not establish a Pi Platform completion call from supplied backend source.",
      evidence(backendFiles, /\/complete/)));
  } else {
    findings.push(result("payment-flow", "Pi payment lifecycle", "not-applicable",
      "No Pi.createPayment call was found in supplied frontend source."));
  }

  if (auth) {
    const routeFound = route(ROUTES.auth);
    findings.push(result("auth-route", "Backend identity verification route", routeFound ? "consistent" : "inconsistent",
      routeFound ? "Matching backend identity route declaration found." :
        "Pi.authenticate is present but the matching backend identity route was not found.",
      evidence(backendFiles, /\/api\/auth\/verify/)));
    findings.push(result("auth-upstream", "Pi access-token verification", platformMe && bearerToken ? "consistent" : "review-required",
      platformMe && bearerToken ? "Pi /me and Bearer-token patterns were found in backend source. UID binding and error handling require review." :
        "Could not establish both a Pi /me request and Bearer-token forwarding pattern.",
      evidence(backendFiles, /\/me/)));
  } else {
    findings.push(result("auth-flow", "Pi authentication flow", "not-applicable",
      "No Pi.authenticate call was found in supplied frontend source."));
  }

  if (declaredScopes.length) {
    const missing = declaredScopes.filter(scope => !front.includes('"' + scope + '"') && !front.includes("'" + scope + "'"));
    findings.push(result("declared-scopes", "Declared Pi authentication scopes", missing.length ? "inconsistent" : "consistent",
      missing.length ? "Declared scopes not found in supplied frontend source: " + missing.join(", ") :
        "All declared scope strings were found in frontend source. This does not establish least privilege.",
      evidence(frontendFiles, /Pi\s*\.\s*authenticate/)));
  } else {
    findings.push(result("declared-scopes", "Declared Pi authentication scopes", "review-required",
      "No declared scope baseline was supplied; least-privilege scope consistency cannot be assessed."));
  }

  const syntaxReports = [...frontendFiles, ...backendFiles].map(file => ({
    fileName: file.fileName, syntaxValid: analyzePiSource(file.source, file.fileName).syntaxValid
  }));
  findings.push(result("source-parse", "Supplied source syntax",
    syntaxReports.every(x => x.syntaxValid) ? "consistent" : "inconsistent",
    syntaxReports.every(x => x.syntaxValid) ? "All supplied files parsed without syntax diagnostics." :
      "At least one supplied file contains parser syntax diagnostics."));
  const inconsistent = findings.some(x => x.status === "inconsistent");
  const review = findings.some(x => x.status === "review-required");
  return {
    analyzer: "Utility Fabric Pi Passport Cross-File Consistency",
    analyzerVersion: "0.1.0",
    assessment: inconsistent ? "inconsistent" : review ? "review-required" : "signals-consistent",
    files: { frontend: frontendFiles.length, backend: backendFiles.length, totalCharacters: total },
    findings,
    limitations: [
      "Static cross-file pattern matching only; no framework-aware route resolution or call-graph analysis.",
      "Does not prove callback execution, authenticated route reachability, payment ownership, transaction verification, or safe fulfillment.",
      "Computed paths, wrappers, generated code, aliases and runtime configuration may be missed.",
      "A consistent result is not a security certification, Pi approval, or production-readiness decision."
    ]
  };
}
