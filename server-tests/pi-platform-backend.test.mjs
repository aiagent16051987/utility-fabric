import test from "node:test";
import assert from "node:assert/strict";
import {createPiPlatformBackend} from "../server/pi-platform-backend.mjs";
const TOKEN="a".repeat(32),UID="test-user-uid",PAYMENT_ID="test-payment-001",TXID="a".repeat(64);
function fixture({paymentOverrides={},apiResponses={}}={}){
 const calls=[];
 const payment={identifier:PAYMENT_ID,user_uid:UID,amount:0.001,memo:"Utility Fabric Sandbox integration test",metadata:{utilityFabricSandboxTest:true},direction:"user_to_app",network:"Pi Testnet",status:{developer_approved:false,transaction_verified:true,developer_completed:false},transaction:{txid:TXID,verified:true},...paymentOverrides};
 const fetchImpl=async(url,options={})=>{calls.push({url:String(url),options});const u=String(url);let status=200,data={};if(u.endsWith("/me"))data={uid:UID,username:"sandbox-user"};else if(u.endsWith("/payments/"+PAYMENT_ID)&&options.method!=="POST")data=payment;else if(u.endsWith("/approve"))data={approved:true};else if(u.endsWith("/complete"))data={completed:true};else{status=404;data={error:"not found"};}return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json"}});};
 const server=createPiPlatformBackend({apiKey:"server-secret-test-only",allowedOrigin:"https://app.example",fetchImpl,apiBase:"https://api.minepi.com/v2"});
 return {server,calls};
}
async function withServer(server,fn){await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));const address=server.address();try{return await fn("http://127.0.0.1:"+address.port);}finally{await new Promise((resolve,reject)=>server.close(error=>error?reject(error):resolve()));}}
const headers={"Content-Type":"application/json","Authorization":"Bearer "+TOKEN,"Origin":"https://app.example"};
test("rejects insecure non-local backend origins",()=>{assert.throws(()=>createPiPlatformBackend({apiKey:"server-secret",allowedOrigin:"http://public.example"}),/HTTPS/);});
test("health endpoint exposes no credentials",async()=>{const {server}=fixture();await withServer(server,async base=>{const r=await fetch(base+"/health");assert.equal(r.status,200);assert.deepEqual(await r.json(),{ok:true,service:"utility-fabric-pi-sandbox-backend",mode:"sandbox-test-only"});});});
test("rejects unapproved browser origins",async()=>{const {server}=fixture();await withServer(server,async base=>{const r=await fetch(base+"/api/auth/verify",{method:"POST",headers:{...headers,Origin:"https://attacker.example"},body:"{}"});assert.equal(r.status,403);});});
test("verifies user token against Pi /me and returns minimal identity",async()=>{const {server,calls}=fixture();await withServer(server,async base=>{const r=await fetch(base+"/api/auth/verify",{method:"POST",headers,body:"{}"});assert.equal(r.status,200);assert.deepEqual(await r.json(),{verified:true,uid:UID,username:"sandbox-user"});assert.match(calls[0].options.headers.Authorization,/^Bearer /);});});
test("approval requires ownership and exact test payment metadata",async()=>{const {server,calls}=fixture();await withServer(server,async base=>{const r=await fetch(base+"/api/payments/approve",{method:"POST",headers,body:JSON.stringify({paymentId:PAYMENT_ID})});assert.equal(r.status,200);const approve=calls.find(x=>x.url.endsWith("/approve"));assert.ok(approve);assert.equal(approve.options.headers.Authorization,"Key server-secret-test-only");});});
test("rejects payment owned by a different user",async()=>{const {server}=fixture({paymentOverrides:{user_uid:"someone-else"}});await withServer(server,async base=>{const r=await fetch(base+"/api/payments/approve",{method:"POST",headers,body:JSON.stringify({paymentId:PAYMENT_ID})});assert.equal(r.status,403);});});
test("rejects mainnet or non-diagnostic payments",async()=>{const {server}=fixture({paymentOverrides:{network:"Pi Network"}});await withServer(server,async base=>{const r=await fetch(base+"/api/payments/approve",{method:"POST",headers,body:JSON.stringify({paymentId:PAYMENT_ID})});assert.equal(r.status,409);});});
test("completes only a Pi-verified transaction matching the supplied txid",async()=>{const {server,calls}=fixture({paymentOverrides:{status:{developer_approved:true,transaction_verified:true,developer_completed:false}}});await withServer(server,async base=>{const r=await fetch(base+"/api/payments/complete",{method:"POST",headers,body:JSON.stringify({paymentId:PAYMENT_ID,txid:TXID})});assert.equal(r.status,200);assert.ok(calls.find(x=>x.url.endsWith("/complete")));});});
test("blocks completion until Pi marks transaction verified",async()=>{const {server}=fixture({paymentOverrides:{status:{developer_approved:true,transaction_verified:false,developer_completed:false},transaction:{txid:TXID,verified:false}}});await withServer(server,async base=>{const r=await fetch(base+"/api/payments/complete",{method:"POST",headers,body:JSON.stringify({paymentId:PAYMENT_ID,txid:TXID})});assert.equal(r.status,409);});});
test("rejects missing bearer tokens and malformed JSON",async()=>{const {server}=fixture();await withServer(server,async base=>{const missing=await fetch(base+"/api/auth/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"});assert.equal(missing.status,401);const malformed=await fetch(base+"/api/auth/verify",{method:"POST",headers,body:"{"});assert.equal(malformed.status,400);});});
test("server API key never appears in browser response",async()=>{const {server}=fixture();await withServer(server,async base=>{const r=await fetch(base+"/api/auth/verify",{method:"POST",headers,body:"{}"});const text=await r.text();assert.equal(text.includes("server-secret-test-only"),false);});});

test("rejects JSON endpoints with an incorrect content type",async()=>{const {server}=fixture();await withServer(server,async base=>{const r=await fetch(base+"/api/auth/verify",{method:"POST",headers:{"Authorization":"Bearer "+TOKEN,"Origin":"https://app.example","Content-Type":"text/plain"},body:"{}"});assert.equal(r.status,415);});});
test("rejects oversized request bodies before processing credentials",async()=>{const {server}=fixture();await withServer(server,async base=>{const r=await fetch(base+"/api/auth/verify",{method:"POST",headers:{...headers},body:JSON.stringify({padding:"x".repeat(17000)})});assert.equal(r.status,413);});});
test("rejects a mismatched payment identifier returned by Pi",async()=>{const {server}=fixture({paymentOverrides:{identifier:"different-payment"}});await withServer(server,async base=>{const r=await fetch(base+"/api/payments/approve",{method:"POST",headers,body:JSON.stringify({paymentId:PAYMENT_ID})});assert.equal(r.status,502);});});
test("does not report an already-completed payment for a mismatched transaction id",async()=>{const {server}=fixture({paymentOverrides:{status:{developer_approved:true,transaction_verified:true,developer_completed:true}}});await withServer(server,async base=>{const r=await fetch(base+"/api/payments/complete",{method:"POST",headers,body:JSON.stringify({paymentId:PAYMENT_ID,txid:"b".repeat(64)})});assert.equal(r.status,409);});});

test("treats an already-completed payment as idempotent only for the verified matching txid",async()=>{
 const {server,calls}=fixture({paymentOverrides:{status:{developer_approved:true,transaction_verified:true,developer_completed:true}}});
 await withServer(server,async base=>{
  const r=await fetch(base+"/api/payments/complete",{method:"POST",headers,body:JSON.stringify({paymentId:PAYMENT_ID,txid:TXID})});
  assert.equal(r.status,200);
  assert.deepEqual(await r.json(),{completed:true,alreadyCompleted:true});
  assert.equal(calls.some(x=>x.url.endsWith("/complete")),false);
 });
});
