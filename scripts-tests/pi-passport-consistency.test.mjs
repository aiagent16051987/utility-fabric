import test from "node:test";
import assert from "node:assert/strict";
import { analyzePiProject } from "../scripts/pi-passport-consistency.mjs";

const frontend = [{fileName:"app.ts",source:`
Pi.init({version:"2.0",sandbox:true});
Pi.authenticate(["username","payments"], onIncomplete);
Pi.createPayment(data,{
 onReadyForServerApproval: approve,
 onReadyForServerCompletion: complete
});
await postJson(base,"/api/auth/verify",token,{});
await postJson(base,"/api/payments/approve",token,{paymentId});
await postJson(base,"/api/payments/complete",token,{paymentId,txid});
`}];
const backend = [{fileName:"server.mjs",source:`
const PI_API_BASE = "https://api.minepi.com/v2";
if (url.pathname === "/api/auth/verify") {
 await fetch(PI_API_BASE + "/me", {headers:{Authorization:"Bearer "+token}});
}
if (url.pathname === "/api/payments/approve") {
 await fetch(PI_API_BASE + "/payments/" + id + "/approve");
}
if (url.pathname === "/api/payments/complete") {
 await fetch(PI_API_BASE + "/payments/" + id + "/complete");
}
`}];

test("recognizes matching frontend callbacks, backend routes and Pi Platform operations",()=>{
 const report=analyzePiProject({frontendFiles:frontend,backendFiles:backend,declaredScopes:["username","payments"]});
 assert.equal(report.assessment,"signals-consistent");
 assert.ok(report.findings.every(x=>x.status==="consistent"||x.status==="not-applicable"));
});
test("detects a missing backend completion route",()=>{
 const broken=[{fileName:"server.mjs",source:backend[0].source.replace('if (url.pathname === "/api/payments/complete") {','if (url.pathname === "/api/payments/finalize") {')}];
 const report=analyzePiProject({frontendFiles:frontend,backendFiles:broken,declaredScopes:["username","payments"]});
 assert.equal(report.findings.find(x=>x.id==="route-complete")?.status,"inconsistent");
 assert.equal(report.assessment,"inconsistent");
});
test("detects missing payment callbacks and missing auth verification route",()=>{
 const report=analyzePiProject({frontendFiles:[{fileName:"app.js",source:'Pi.authenticate(["username"]); Pi.createPayment(data, {});'}],backendFiles:[]});
 assert.equal(report.findings.find(x=>x.id==="payment-callback-pair")?.status,"inconsistent");
 assert.equal(report.findings.find(x=>x.id==="auth-route")?.status,"inconsistent");
});
test("does not equate local route names with Pi Platform upstream calls",()=>{
 const report=analyzePiProject({frontendFiles:frontend,backendFiles:[{fileName:"server.js",source:'if (url.pathname === "/api/payments/approve") {} if (url.pathname === "/api/payments/complete") {} if (url.pathname === "/api/auth/verify") {}'}],declaredScopes:["username","payments"]});
 assert.equal(report.findings.find(x=>x.id==="upstream-approve")?.status,"review-required");
 assert.equal(report.findings.find(x=>x.id==="upstream-complete")?.status,"review-required");
});
test("rejects oversized projects and invalid file inputs",()=>{
 assert.throws(()=>analyzePiProject({frontendFiles:[{fileName:"a.js",source:"x".repeat(1_000_001)}],backendFiles:[]}),/1,000,000/);
 assert.throws(()=>analyzePiProject({frontendFiles:[{fileName:"a.js"}],backendFiles:[]}),/source text/);
});
test("marks absent Pi payment flow not applicable",()=>{
 const report=analyzePiProject({frontendFiles:[{fileName:"app.js",source:"console.log('hello')"}],backendFiles:[]});
 assert.equal(report.findings.find(x=>x.id==="payment-flow")?.status,"not-applicable");
});
