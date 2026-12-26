export type PiScope = "username" | "payments" | "wallet_address" | "in_app_notifications";
export interface PiPaymentDTO {
  identifier:string; user_uid:string; amount:number; memo:string; metadata:Record<string,unknown>;
  direction:"user_to_app"|"app_to_user"; network:string;
  status:{developer_approved:boolean;transaction_verified:boolean;developer_completed:boolean;cancelled:boolean;user_cancelled:boolean};
  transaction:null|{txid:string;verified:boolean};
}
export interface PiAuthResult {accessToken:string;user:{uid:string;username:string;};}
export interface PiPaymentCallbacks {
  onReadyForServerApproval:(paymentId:string)=>void|Promise<void>;
  onReadyForServerCompletion:(paymentId:string,txid:string)=>void|Promise<void>;
  onCancel:(paymentId:string)=>void;
  onError:(error:Error,payment?:PiPaymentDTO)=>void;
}
export interface PiSdk {
  init(options:{version:"2.0";sandbox:true}):void|Promise<void>;
  nativeFeaturesList():Promise<string[]>;
  authenticate(scopes:PiScope[],onIncompletePaymentFound:(payment:PiPaymentDTO)=>void):Promise<PiAuthResult>;
  createPayment(data:{amount:number;memo:string;metadata:Record<string,unknown>},callbacks:PiPaymentCallbacks):void;
}
declare global { interface Window { Pi?:PiSdk; } }
const SDK_URL="https://sdk.minepi.com/pi-sdk.js";
let sdkLoad:Promise<PiSdk>|undefined;
let initialization:Promise<PiSdk>|undefined;
let initialized=false;
export function loadPiSdk(doc:Document=document,timeoutMs=15000):Promise<PiSdk>{
  const view=doc.defaultView;
  if(!view)return Promise.reject(new Error("Pi SDK requires a browser document with a window."));
  if(view.Pi)return Promise.resolve(view.Pi);
  if(sdkLoad)return sdkLoad;
  sdkLoad=new Promise<PiSdk>((resolve,reject)=>{
    let script=doc.querySelector<HTMLScriptElement>('script[data-utility-fabric-pi-sdk="true"]');
    const created=!script;
    if(!script){script=doc.createElement("script");script.src=SDK_URL;script.async=true;script.dataset.utilityFabricPiSdk="true";}
    const timer=view.setTimeout(()=>{cleanup();reject(new Error("Pi SDK load timed out. Check connectivity and the official SDK host."));},timeoutMs);
    const cleanup=()=>{view.clearTimeout(timer);script!.removeEventListener("load",onLoad);script!.removeEventListener("error",onError);};
    const onLoad=()=>{cleanup();const sdk=view.Pi;if(!sdk){reject(new Error("Official Pi SDK script loaded but window.Pi is unavailable."));return;}resolve(sdk);};
    const onError=()=>{cleanup();reject(new Error("Could not load the official Pi SDK from sdk.minepi.com."));};
    script.addEventListener("load",onLoad,{once:true});script.addEventListener("error",onError,{once:true});
    if(view.Pi){cleanup();resolve(view.Pi);return;}
    if(created)doc.head.append(script);
  }).catch(error=>{sdkLoad=undefined;throw error;});
  return sdkLoad;
}
export async function initializePiSandbox():Promise<PiSdk>{
  if(initialized)return loadPiSdk();
  if(initialization)return initialization;
  initialization=(async()=>{
    const sdk=await loadPiSdk();
    // Pi SDK initialization may be asynchronous in current SDK builds. Do not expose
    // the SDK to callers until initialization has settled successfully.
    await sdk.init({version:"2.0",sandbox:true});
    initialized=true;
    return sdk;
  })().catch(error=>{initialization=undefined;throw error;});
  return initialization;
}
export function isPiSandboxInitialized():boolean{return initialized;}
