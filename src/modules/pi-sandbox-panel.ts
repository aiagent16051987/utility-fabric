import {initializePiSandbox,type PiAuthResult,type PiPaymentDTO,type PiSdk} from "../core/pi-sdk-bridge";

function el<K extends keyof HTMLElementTagNameMap>(tag:K,cls?:string,text?:string):HTMLElementTagNameMap[K]{
 const node=document.createElement(tag);
 if(cls)node.className=cls;
 if(text!==undefined)node.textContent=text;
 return node;
}
function field(label:string,value:string,placeholder:string){
 const wrap=el("label");
 wrap.append(document.createTextNode(label));
 const input=el("input");
 input.value=value;
 input.placeholder=placeholder;
 wrap.append(input);
 return {wrap,input};
}
function safeEndpoint(value:string):string{
 const url=new URL(value);
 if(url.username||url.password||url.search||url.hash)throw new Error("Backend URL must not contain credentials, query parameters or fragments.");
 if(url.protocol!=="https:"&&!(url.protocol==="http:"&&["localhost","127.0.0.1"].includes(url.hostname)))throw new Error("Use HTTPS for remote backends; HTTP is allowed only for localhost.");
 return url.toString().replace(/\/+$/,"");
}
async function postJson(base:string,path:string,token:string,body:unknown):Promise<Record<string,unknown>>{
 const response=await fetch(base+path,{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+token},body:JSON.stringify(body),credentials:"omit",cache:"no-store"});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(typeof data.error==="string"?data.error:"Backend request failed ("+response.status+").");
 return data as Record<string,unknown>;
}
export function createPiSandboxPanel():HTMLElement{
 const panel=el("section","panel registry pi-sandbox-panel");
 panel.append(
  el("p","eyebrow","PI SANDBOX · LIVE SDK DIAGNOSTICS"),
  el("h3",undefined,"Pi Sandbox integration lab"),
  el("p","fine","Explicitly loads the official Pi SDK, initializes SDK v2 in Sandbox mode, checks native features and optionally verifies a sandbox identity/payment through your own backend. No production/Mainnet payment mode exists here.")
 );
 const backend=field("Your backend base URL","http://localhost:8787","https://your-test-backend.example");
 const fields=el("div","passport-fields");fields.append(backend.wrap);
 const controls=el("div","pi-lab-controls");
 const init=el("button",undefined,"Load & initialize Pi Sandbox SDK");
 const features=el("button","secondary","Check native features");
 const auth=el("button","secondary","Authenticate / recover incomplete payment");
 const verify=el("button","secondary","Verify identity with backend");
 const pay=el("button","secondary","Run 0.001 Test Pi payment");
 features.disabled=auth.disabled=verify.disabled=pay.disabled=true;
 controls.append(init,features,auth,verify,pay);
 const status=el("p","fine","Not connected. Pi SDK is not loaded until you explicitly initialize Sandbox.");
 status.setAttribute("aria-live","polite");
 const result=el("pre","pi-lab-output","No SDK diagnostics yet.");
 const warning=el("p","fine","Sandbox setup requires your app to be registered in Pi Developer Portal, a configured Development URL and Sandbox authorization in Pi Utilities. Test Pi has no monetary value. This tool never requests a Server API Key.");
 panel.append(fields,controls,status,result,warning);
 let sdk:PiSdk|undefined;
 let authResult:PiAuthResult|undefined;
 let pendingIncomplete:PiPaymentDTO|undefined;
 let backendUrl="";
 let paymentRecoveryRequired=false;
 let backendIdentityVerified=false;
 let paymentInFlight=false;
 const updateControls=()=>{features.disabled=!sdk;auth.disabled=!sdk||paymentInFlight;verify.disabled=!authResult||paymentInFlight;pay.disabled=!sdk||!authResult||!backendIdentityVerified||Boolean(pendingIncomplete)||paymentRecoveryRequired||paymentInFlight;};
 const log=(message:string)=>{result.textContent=message;};
 const setStatus=(message:string)=>{status.textContent=message;};
 const getPendingIncomplete=():PiPaymentDTO|undefined=>pendingIncomplete;

 init.addEventListener("click",async()=>{
  init.disabled=true;setStatus("Loading official Pi SDK…");
  try{
   sdk=await initializePiSandbox();
   setStatus("Pi SDK loaded and initialized with version 2.0, sandbox:true.");
   log("SDK: available\nInitialization: complete\nMode: Sandbox only\nMainnet payment mode: unavailable");
   updateControls();
  }catch(error){
   setStatus(error instanceof Error?error.message:"SDK initialization failed.");
   log("Initialization failed.");
  }finally{init.disabled=false;}
 });
 features.addEventListener("click",async()=>{
  if(!sdk)return;
  features.disabled=true;
  try{
   const list=await sdk.nativeFeaturesList();
   log("Pi native features detected:\n"+(list.length?list.map(x=>"• "+x).join("\n"):"No optional native features reported.")+"\n\nThis confirms an SDK response only; it does not certify app listing compatibility.");
  }catch(error){log(error instanceof Error?error.message:"Native feature check failed.");}
  finally{features.disabled=false;}
 });
 auth.addEventListener("click",async()=>{
  if(!sdk)return;
  auth.disabled=true;authResult=undefined;backendIdentityVerified=false;pendingIncomplete=undefined;updateControls();
  setStatus("Waiting for explicit Pi Sandbox authentication consent…");
  try{
   authResult=await sdk.authenticate(["username","payments"],payment=>{
    pendingIncomplete=payment;
    paymentRecoveryRequired=true;
    updateControls();
    setStatus("An incomplete Pi payment was reported. It must be reconciled before another payment.");
    log("Incomplete payment detected:\nID: "+payment.identifier+"\nTransaction verified: "+String(payment.status.transaction_verified)+"\nDeveloper completed: "+String(payment.status.developer_completed));
   });
   updateControls();
   log("Pi username: "+authResult.user.username+"\nApp-local UID: "+authResult.user.uid+"\nAccess token: kept in memory only; not displayed or persisted.\nNext: verify this token with your backend.");
   const incomplete=getPendingIncomplete();
   if(incomplete){
    const txid=incomplete.transaction?.txid;
    if(incomplete.status.transaction_verified&&incomplete.transaction?.verified&&txid){
     try{
      backendUrl=safeEndpoint(backend.input.value);
      const recovered=await postJson(backendUrl,"/api/payments/complete",authResult.accessToken,{paymentId:incomplete.identifier,txid});
      if(recovered.completed!==true)throw new Error("Backend did not confirm incomplete payment completion.");
      pendingIncomplete=undefined;paymentRecoveryRequired=false;
      setStatus("Previously incomplete Sandbox payment was verified and completed by your backend.");
      log("Incomplete payment recovery succeeded. You may run another Sandbox test.");
     }catch(error){
      paymentRecoveryRequired=true;
      setStatus("Incomplete payment recovery failed: "+(error instanceof Error?error.message:"unknown error")+". New payments remain blocked.");
     }
    }else{
     paymentRecoveryRequired=true;
     setStatus("Incomplete payment has no verified transaction yet. New payments remain blocked until reconciled.");
    }
   }
   updateControls();
  }catch(error){
   setStatus(error instanceof Error?error.message:"Pi authentication failed.");
   pay.disabled=true;
  }finally{auth.disabled=false;}
 });
 verify.addEventListener("click",async()=>{
  if(!authResult)return;
  verify.disabled=true;
  try{
   backendUrl=safeEndpoint(backend.input.value);
   const verified=await postJson(backendUrl,"/api/auth/verify",authResult.accessToken,{});
   if(verified.verified!==true||typeof verified.uid!=="string")throw new Error("Backend did not return a verified identity.");
   if(verified.uid!==authResult.user.uid)throw new Error("Backend identity does not match the authenticated Pi account.");
   backendIdentityVerified=true;
   setStatus("Backend verified the same Pi account with the Pi Platform API.");
   log("Server-verified UID: "+verified.uid+"\nUsername: "+String(verified.username??"not supplied")+"\nAccess token: never displayed, logged or stored by this UI.");
   updateControls();
  }catch(error){setStatus(error instanceof Error?error.message:"Backend verification failed.");}
  finally{verify.disabled=false;}
 });
 pay.addEventListener("click",()=>{
  if(!sdk||!authResult||!backendIdentityVerified||pendingIncomplete||paymentRecoveryRequired||paymentInFlight)return;
  paymentInFlight=true;updateControls();
  setStatus("Opening Pi Sandbox payment overlay. Confirm only if you intend to test with Test Pi.");
  try{
   backendUrl=safeEndpoint(backend.input.value);
   sdk.createPayment(
    {amount:0.001,memo:"Utility Fabric Sandbox integration test",metadata:{utilityFabricSandboxTest:true,tool:"utility-fabric"}},
    {
     onReadyForServerApproval:async paymentId=>{
      try{
       const approval=await postJson(backendUrl,"/api/payments/approve",authResult!.accessToken,{paymentId});
       if(approval.approved!==true)throw new Error("Backend did not confirm Pi payment approval.");
       setStatus("Pi Platform approved the Sandbox test payment. Waiting for user transaction.");
      }catch(error){paymentRecoveryRequired=true;paymentInFlight=false;updateControls();setStatus("Server approval failed. Re-authenticate to reconcile the incomplete payment: "+(error instanceof Error?error.message:"unknown error"));}
     },
     onReadyForServerCompletion:async(paymentId,txid)=>{
      try{
       const completion=await postJson(backendUrl,"/api/payments/complete",authResult!.accessToken,{paymentId,txid});
       if(completion.completed!==true)throw new Error("Backend did not confirm Pi payment completion.");
       paymentRecoveryRequired=false;paymentInFlight=false;
       setStatus("Pi Platform confirmed payment completion in Sandbox.");
       log("Sandbox payment lifecycle completed.\nPayment ID: "+paymentId+"\nTransaction ID: "+txid+"\nNo product or real-value asset was delivered.");
       updateControls();
      }catch(error){
       paymentRecoveryRequired=true;paymentInFlight=false;updateControls();
       setStatus("Server completion failed. New payments are blocked; authenticate again to recover the incomplete payment.");
       log("Payment remains unresolved. Do not deliver anything. Backend error: "+(error instanceof Error?error.message:"unknown error"));
      }
     },
     onCancel:paymentId=>{paymentInFlight=false;updateControls();setStatus("Sandbox payment cancelled: "+paymentId);},
     onError:error=>{paymentInFlight=false;paymentRecoveryRequired=true;updateControls();setStatus("Sandbox payment error: "+error.message+". Re-authenticate to check for an incomplete payment.");}
    }
   );
  }catch(error){paymentInFlight=false;updateControls();setStatus(error instanceof Error?error.message:"Could not start sandbox payment.");}
 });
 return panel;
}
