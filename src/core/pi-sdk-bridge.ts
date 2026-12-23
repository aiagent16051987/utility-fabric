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
  init(options:{version:"2.0";sandbox:true}):void;
  nativeFeaturesList():Promise<string[]>;
  authenticate(scopes:PiScope[],onIncompletePaymentFound:(payment:PiPaymentDTO)=>void):Promise<PiAuthResult>;
  createPayment(data:{amount:number;memo:string;metadata:Record<string,unknown>},callbacks:PiPaymentCallbacks):void;
}
declare global { interface Window { Pi?:PiSdk; } }
const SDK_URL="https://sdk.minepi.com/pi-sdk.js";
let sdkLoad:Promise<PiSdk>|undefined;
let initialized=false;
export function loadPiSdk(doc:Document=document,timeoutMs=15000):Promise<PiSdk>{
  if(doc.defaultView?.Pi)return Promise.resolve(doc.defaultView.Pi);
  if(sdkLoad)return sdkLoad;
  sdkLoad=new Promise<PiSdk>((resolve,reject)=>{
    let script=doc.querySelector<HTMLScriptElement>('script[data-utility-fabric-pi-sdk="true"]');
    const created=!script;
    if(!script){script=doc.createElement("script");script.src=SDK_URL;script.async=true;script.dataset.utilityFabricPiSdk="true";}
    const timer=doc.defaultView!.setTimeout(()=>{cleanup();reject(new Error("Pi SDK load timed out. Check connectivity and the official SDK host."));},timeoutMs);
    const cleanup=()=>{doc.defaultView!.clearTimeout(timer);script!.removeEventListener("load",onLoad);script!.removeEventListener("error",onError);};
    const onLoad=()=>{cleanup();const sdk=doc.defaultView?.Pi;if(!sdk){reject(new Error("Official Pi SDK script loaded but window.Pi is unavailable."));return;}resolve(sdk);};
    const onError=()=>{cleanup();reject(new Error("Could not load the official Pi SDK from sdk.minepi.com."));};
    script.addEventListener("load",onLoad,{once:true});script.addEventListener("error",onError,{once:true});
    if(!created&&doc.defaultView?.Pi){cleanup();resolve(doc.defaultView.Pi);return;}
    if(created)doc.head.append(script);
  }).catch(error=>{sdkLoad=undefined;throw error;});
  return sdkLoad;
}
export async function initializePiSandbox():Promise<PiSdk>{
  const sdk=await loadPiSdk();
  if(!initialized){sdk.init({version:"2.0",sandbox:true});initialized=true;}
  return sdk;
}
export function isPiSandboxInitialized():boolean{return initialized;}
