export type FindingStatus = "observed" | "missing" | "review-required" | "not-applicable";
export type FindingSeverity = "critical" | "high" | "medium" | "info";
export interface PiAppAuditInput { appName:string; appUrl:string; privacyPolicyUrl:string; transactionPolicy:"pi-only"|"mixed"|"not-applicable"; frontendSource:string; backendSource:string; }
export interface PassportFinding { id:string; title:string; status:FindingStatus; severity:FindingSeverity; detail:string; evidence?:string; }
export interface PiAppPassport { schemaVersion:"1.0"; tool:"Utility Fabric Pi App Passport"; appName:string; appUrl:string; generatedAt:string; assessment:"needs-attention"|"review-recommended"|"signals-observed"; counts:{observed:number;missing:number;reviewRequired:number;notApplicable:number}; findings:PassportFinding[]; limitations:string[]; digestSha256:string; }
export const PI_PASSPORT_LIMITS = Object.freeze({ appName:120, url:2048, source:200_000 });

/** Reject malformed or excessively large inputs before running source-pattern checks. */
export function validatePiAppAuditInput(input:PiAppAuditInput):void {
 if(!input || typeof input!=="object") throw new TypeError("Assessment input must be an object.");
 for(const [field,value] of [["appName",input.appName],["appUrl",input.appUrl],["privacyPolicyUrl",input.privacyPolicyUrl],["frontendSource",input.frontendSource],["backendSource",input.backendSource]] as const) {
  if(typeof value!=="string") throw new TypeError(field+" must be text.");
 }
 if(input.appName.length>PI_PASSPORT_LIMITS.appName) throw new RangeError("Application name exceeds 120 characters.");
 if(input.appUrl.length>PI_PASSPORT_LIMITS.url||input.privacyPolicyUrl.length>PI_PASSPORT_LIMITS.url) throw new RangeError("A URL field exceeds 2048 characters.");
 if(input.frontendSource.length>PI_PASSPORT_LIMITS.source||input.backendSource.length>PI_PASSPORT_LIMITS.source) throw new RangeError("Each source field is limited to 200,000 characters.");
 if(!["pi-only","mixed","not-applicable"].includes(input.transactionPolicy)) throw new TypeError("Transaction policy is not supported.");
}
function has(source:string, pattern:RegExp):boolean { return pattern.test(source); }
function evidenceLine(source:string, pattern:RegExp):string|undefined { const lines=source.split(/\r?\n/); const index=lines.findIndex(line=>pattern.test(line)); return index<0?undefined:"Line "+(index+1)+": "+lines[index]!.trim().slice(0,220); }
function finding(id:string,title:string,status:FindingStatus,severity:FindingSeverity,detail:string,evidence?:string):PassportFinding { return evidence?{id,title,status,severity,detail,evidence}:{id,title,status,severity,detail}; }
/** Offline source-pattern assessment. An observed pattern never proves secure runtime behavior. */
export function auditPiApp(input:PiAppAuditInput):PassportFinding[] {
 validatePiAppAuditInput(input);
 const frontend=input.frontendSource, backend=input.backendSource, findings:PassportFinding[]=[];
 let validUrl=false;
 try { const url=new URL(input.appUrl); validUrl=url.protocol==="https:"; if(url.hostname.toLowerCase().startsWith("pi")) findings.push(finding("branding-domain","Pi trademark / domain review","review-required","medium","Hostname begins with 'pi'. Confirm Pi trademark and listing compliance.")); else findings.push(finding("branding-domain","Pi trademark / domain review","review-required","info","No hostname-prefix warning detected. This is not trademark clearance.")); } catch {}
 findings.push(finding("https-url","Production URL uses HTTPS",validUrl?"observed":"missing","high",validUrl?"Supplied app URL uses HTTPS.":"Provide a valid HTTPS production URL."));
 let validPrivacy=false; try { validPrivacy=new URL(input.privacyPolicyUrl).protocol==="https:"; } catch {}
 findings.push(finding("privacy-policy","Privacy policy URL",validPrivacy?"observed":"missing","medium",validPrivacy?"An HTTPS privacy-policy URL was supplied; its content has not been reviewed.":"Supply an HTTPS privacy-policy URL and review its content."));
 const sdk=/https:\/\/sdk\.minepi\.com\/pi-sdk\.js/i;
 findings.push(finding("sdk-loaded","Official Pi JavaScript SDK loaded",has(frontend,sdk)?"observed":"missing","high","Checks for the official SDK script URL.",evidenceLine(frontend,sdk)));
 const init=/(?:window\s*\.\s*)?Pi\s*\.\s*init\s*\(/;
 findings.push(finding("sdk-initialized","Pi SDK initialization",has(frontend,init)?"observed":"missing","high","Checks for Pi.init(); does not verify initialization order or runtime success.",evidenceLine(frontend,init)));
 const auth=/(?:window\s*\.\s*)?Pi\s*\.\s*authenticate\s*\(/;
 findings.push(finding("pi-auth","Pi authentication flow",has(frontend,auth)?"observed":"missing","high","Checks for Pi.authenticate(); backend token verification is separate.",evidenceLine(frontend,auth)));
 const me=/api\.minepi\.com\/v2\/me|\/v2\/me/;
 const bearer=/Authorization\s*[:=].{0,80}Bearer|Bearer\s*\+|Bearer\s*\$\{/i;
 const serverAuth=has(backend,me)&&has(backend,bearer);
 findings.push(finding("server-auth-verification","Backend verifies access token with Pi /me",serverAuth?"observed":"missing","critical","Requires /v2/me and Bearer authorization patterns in supplied backend source. Not a live API verification.",serverAuth?evidenceLine(backend,me):undefined));
 const secret=/(?:PI_API_KEY|SERVER_API_KEY|serverApiKey|server_api_key|Authorization\s*[:=]\s*["']Key\s+)/i;
 const frontendSecret=has(frontend,secret);
 findings.push(finding("frontend-secret-scan","No obvious server-key pattern in frontend",frontendSecret?"missing":"observed",frontendSecret?"critical":"high",frontendSecret?"A server API key identifier or Key authorization pattern appears in frontend source. Remove it and rotate exposed credentials.":"No common server-key pattern detected. This is not a secret-scanning certification.",frontendSecret?evidenceLine(frontend,secret):undefined));
 const envSecret=/(?:process\s*\.\s*env\s*(?:\.|\[)[^\n]{0,80}(?:PI|SERVER)[^\n]{0,40}API[^\n]{0,20}KEY|(?:PI|SERVER)_API_KEY\s*=)/i;
 findings.push(finding("backend-secret-config","Backend server-key configuration",has(backend,envSecret)?"observed":"review-required","medium",has(backend,envSecret)?"Common environment-based server-key configuration pattern found; verify deployment secret storage.":"No common environment-variable pattern found. A managed secret store may still be valid; inspect deployment configuration.",evidenceLine(backend,envSecret)));
 const payment=/(?:window\s*\.\s*)?Pi\s*\.\s*createPayment\s*\(/;
 const helperPackage=/(?:pi-sdk-js|pi-sdk-react|pi-sdk-nextjs|pi-sdk-rails|@pinetwork\/pi-sdk-js|usePiPurchase|PiSdkBase)/i;
 const directPayment=has(frontend,payment);
 const helperDetected=has(frontend,helperPackage)||has(backend,helperPackage);
 if(!directPayment&&!helperDetected) findings.push(finding("payment-flow","Pi payment server handshake","not-applicable","info","No direct Pi payment call or known Pi helper-package marker detected in supplied source."));
 else if(helperDetected&&!directPayment) {
  findings.push(finding("payment-helper-package","Pi helper-package integration review","review-required","medium","A Pi SDK helper package or abstraction was detected. Inspect its exact version, generated frontend/backend code and lifecycle handlers; this scanner does not infer that generated code is safe."));
  findings.push(finding("payment-callbacks","Payment lifecycle callback review","review-required","high","The helper package may encapsulate callbacks. Inspect approval, completion, cancellation and incomplete-payment handling in the generated code."));
  findings.push(finding("payment-approve","Backend Pi Platform approval review","review-required","critical","A helper package was detected; inspect its generated backend to confirm the server calls Pi's approval endpoint with a server-only key."));
  findings.push(finding("payment-complete","Backend Pi Platform completion review","review-required","critical","A helper package was detected; inspect its generated backend to confirm completion is verified before delivering paid features."));
  findings.push(finding("payment-policy","Pi-only transaction policy declaration",input.transactionPolicy==="pi-only"?"observed":"missing","high",input.transactionPolicy==="pi-only"?"Developer declares Pi-only transactions; behavior was not independently inspected.":"Confirm transactions comply with Pi's current Pi-only listing requirements."));
 } else {
  const platformHost=/api\.minepi\.com/i;
  const approve=/\/approve\b/i;
  const complete=/\/complete\b/i;
  const approvalObserved=has(backend,platformHost)&&has(backend,approve);
  const completionObserved=has(backend,platformHost)&&has(backend,complete);
  const approvalCallback=/onReadyForServerApproval/;
  const completionCallback=/onReadyForServerCompletion/;
  findings.push(finding("payment-callbacks","Frontend payment callbacks",has(frontend,approvalCallback)&&has(frontend,completionCallback)?"observed":"missing","high","Both documented callbacks should send payment ID and transaction ID to the backend.",evidenceLine(frontend,approvalCallback)));
  findings.push(finding("payment-approve","Backend calls Pi Platform payment approval",approvalObserved?"observed":"missing","critical","Requires both the Pi Platform API host and an approval endpoint pattern; a local /approve route alone is insufficient.",approvalObserved?evidenceLine(backend,platformHost):undefined));
  findings.push(finding("payment-complete","Backend calls Pi Platform payment completion",completionObserved?"observed":"missing","critical","Requires both the Pi Platform API host and a completion endpoint pattern; a local /complete route alone is insufficient.",completionObserved?evidenceLine(backend,platformHost):undefined));
  findings.push(finding("payment-policy","Pi-only transaction policy declaration",input.transactionPolicy==="pi-only"?"observed":"missing","high",input.transactionPolicy==="pi-only"?"Developer declares Pi-only transactions; behavior was not independently inspected.":"Confirm transactions comply with Pi's current Pi-only listing requirements."));
 }
 const redirect=/(?:window\s*\.\s*open\s*\(|window\s*\.\s*location\s*(?:\.\s*href)?\s*=\s*["']https?:\/\/)/i;
 findings.push(finding("external-redirects","External redirect review",has(frontend,redirect)?"review-required":"observed","medium",has(frontend,redirect)?"External navigation pattern detected. Pi listing guidance evaluates redirects case-by-case.":"No common external redirect pattern detected; this does not prove none exist.",evidenceLine(frontend,redirect)));
 const tests=/(?:vitest|jest|playwright|describe\s*\(|it\s*\(|test\s*\()/i;
 findings.push(finding("test-source","Automated test source supplied",has(backend,tests)||has(frontend,tests)?"observed":"review-required","medium","Only common test-framework text is detected. Actual test execution results must be attached and verified separately."));
 return findings;
}
export async function createPiAppPassport(input:PiAppAuditInput,generatedAt=new Date().toISOString()):Promise<PiAppPassport> {
 validatePiAppAuditInput(input);
 if(typeof generatedAt!=="string"||!Number.isFinite(Date.parse(generatedAt))) throw new TypeError("generatedAt must be a valid date-time string.");
 const findings=auditPiApp(input);
 const counts={observed:findings.filter(x=>x.status==="observed").length,missing:findings.filter(x=>x.status==="missing").length,reviewRequired:findings.filter(x=>x.status==="review-required").length,notApplicable:findings.filter(x=>x.status==="not-applicable").length};
 const assessment:PiAppPassport["assessment"]=counts.missing>0?"needs-attention":counts.reviewRequired>0?"review-recommended":"signals-observed";
 const payload={schemaVersion:"1.0" as const,tool:"Utility Fabric Pi App Passport" as const,appName:input.appName.trim()||"Unnamed Pi app",appUrl:input.appUrl.trim(),generatedAt,assessment,counts,findings,limitations:["Offline static source-pattern assessment; not a security audit or Pi Network approval.","Observed means a text pattern was found; it does not prove code execution, endpoint correctness, or secure behavior.","Source is assessed locally in this browser and is not uploaded by this tool.","A human reviewer must inspect full source, deployment configuration, privacy policy, test results and a real Pi Browser end-to-end flow.","Always compare findings with current official Pi documentation."]};
 const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(payload)));
 const digestSha256=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
 return {...payload,digestSha256};
}
