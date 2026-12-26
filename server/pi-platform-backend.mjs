import {createServer} from "node:http";
import {randomUUID} from "node:crypto";
import {fileURLToPath} from "node:url";
const PI_API_BASE="https://api.minepi.com/v2";
const MAX_BODY=16*1024;
const TEST_AMOUNT=0.001;
const TEST_MEMO="Utility Fabric Sandbox integration test";
const PAYMENT_ID=/^[A-Za-z0-9_-]{1,128}$/;
function json(res,status,payload){res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"});res.end(JSON.stringify(payload));}
async function readBody(req){let size=0,chunks=[];for await(const chunk of req){size+=chunk.length;if(size>MAX_BODY)throw Object.assign(new Error("Request body too large."),{status:413});chunks.push(chunk);}if(!chunks.length)return{};if(!/^application\\/json(?:\\s*;|$)/i.test(String(req.headers["content-type"]??"")))throw Object.assign(new Error("Content-Type must be application/json."),{status:415});try{return JSON.parse(Buffer.concat(chunks).toString("utf8"));}catch{throw Object.assign(new Error("Invalid JSON body."),{status:400});}}
function bearer(req){const value=String(req.headers.authorization??"");const match=/^Bearer ([A-Za-z0-9._~+\\/-]{20,4096}={0,2})$/.exec(value);if(!match)throw Object.assign(new Error("A valid Pi access token is required."),{status:401});return match[1];}
export function createPiPlatformBackend({apiKey,allowedOrigin,fetchImpl=fetch,apiBase=PI_API_BASE}={}){
 if(!apiKey||typeof apiKey!=="string")throw new Error("PI_API_KEY is required.");
 if(!allowedOrigin||typeof allowedOrigin!=="string")throw new Error("APP_ORIGIN must be set to the exact frontend origin.");
 const parsedOrigin=new URL(allowedOrigin);const origin=parsedOrigin.origin;const localHttp=parsedOrigin.protocol==="http:"&&["localhost","127.0.0.1"].includes(parsedOrigin.hostname);if(!localHttp&&parsedOrigin.protocol!=="https:")throw new Error("APP_ORIGIN must use HTTPS except for localhost development.");if(![origin,origin+"/"].includes(allowedOrigin))throw new Error("APP_ORIGIN must be an origin only, without a path, query or fragment.");
 const recent=new Map();
 async function pi(path,method="GET",body){const response=await fetchImpl(apiBase+path,{method,headers:{"Authorization":"Key "+apiKey,"Content-Type":"application/json"},...(body===undefined?{}:{body:JSON.stringify(body)}),redirect:"error",signal:AbortSignal.timeout(12000)});const data=await response.json().catch(()=>({}));if(!response.ok)throw Object.assign(new Error("Pi Platform API rejected the request ("+response.status+")."),{status:response.status>=400&&response.status<500?response.status:502});return data;}
 async function verifiedUser(token){const response=await fetchImpl(apiBase+"/me",{headers:{Authorization:"Bearer "+token},redirect:"error",signal:AbortSignal.timeout(12000)});const data=await response.json().catch(()=>({}));if(!response.ok||typeof data.uid!=="string")throw Object.assign(new Error("Pi access token could not be verified by the Platform API."),{status:401});return data;}
 async function ownedTestPayment(paymentId,uid){if(!PAYMENT_ID.test(paymentId))throw Object.assign(new Error("Invalid payment identifier."),{status:400});const payment=await pi("/payments/"+encodeURIComponent(paymentId));if(payment.identifier!==paymentId)throw Object.assign(new Error("Pi returned a mismatched payment identifier."),{status:502});if(payment.user_uid!==uid||payment.direction!=="user_to_app")throw Object.assign(new Error("Payment does not belong to the authenticated user/app."),{status:403});if(payment.network!=="Pi Testnet"||payment.amount!==TEST_AMOUNT||payment.memo!==TEST_MEMO||payment.metadata?.utilityFabricSandboxTest!==true)throw Object.assign(new Error("Payment is not the expected Utility Fabric Testnet diagnostic payment."),{status:409});return payment;}
 const server=createServer(async(req,res)=>{
  const requestId=randomUUID();res.setHeader("X-Request-Id",requestId);
  const requestOrigin=req.headers.origin;
  if(requestOrigin&&requestOrigin!==origin){json(res,403,{error:"Origin not allowed."});return;}
  if(requestOrigin)res.setHeader("Access-Control-Allow-Origin",origin);
  res.setHeader("Vary","Origin");res.setHeader("Access-Control-Allow-Methods","GET, POST, OPTIONS");res.setHeader("Access-Control-Allow-Headers","Content-Type, Authorization");
  if(req.method==="OPTIONS"){res.writeHead(204);res.end();return;}
  const ip=String(req.socket.remoteAddress??"unknown"),now=Date.now(),window=recent.get(ip)??{start:now,count:0};if(now-window.start>60000){window.start=now;window.count=0;}window.count++;recent.set(ip,window);if(recent.size>5000){for(const [key,value] of recent){if(now-value.start>60000)recent.delete(key);if(recent.size<=4000)break;}}if(window.count>60){json(res,429,{error:"Rate limit exceeded."});return;}
  try{
   const url=new URL(req.url??"/","http://localhost");
   if(req.method==="GET"&&url.pathname==="/health"){json(res,200,{ok:true,service:"utility-fabric-pi-sandbox-backend",mode:"sandbox-test-only"});return;}
   if(req.method!=="POST"){json(res,405,{error:"Method not allowed."});return;}
   const body=await readBody(req);if(!body||typeof body!=="object"||Array.isArray(body))throw Object.assign(new Error("JSON body must be an object."),{status:400});const token=bearer(req),user=await verifiedUser(token);
   if(url.pathname==="/api/auth/verify"){json(res,200,{verified:true,uid:user.uid,username:typeof user.username==="string"?user.username:null});return;}
   if(url.pathname==="/api/payments/approve"){
    const payment=await ownedTestPayment(String(body.paymentId??""),user.uid);
    if(payment.status?.developer_approved===true){json(res,200,{approved:true,alreadyApproved:true});return;}
    const result=await pi("/payments/"+encodeURIComponent(payment.identifier)+"/approve","POST");
    json(res,200,{approved:true,result});return;
   }
   if(url.pathname==="/api/payments/complete"){
    const paymentId=String(body.paymentId??""),txid=String(body.txid??"");
    if(!/^[A-Fa-f0-9]{16,128}$/.test(txid))throw Object.assign(new Error("Invalid transaction identifier."),{status:400});
    const payment=await ownedTestPayment(paymentId,user.uid);
    if(payment.status?.developer_completed===true){json(res,200,{completed:true,alreadyCompleted:true});return;}
    if(payment.status?.developer_approved!==true||payment.status?.transaction_verified!==true||payment.transaction?.txid!==txid||payment.transaction?.verified!==true)throw Object.assign(new Error("Pi has not verified this transaction; completion is blocked."),{status:409});
    const result=await pi("/payments/"+encodeURIComponent(payment.identifier)+"/complete","POST",{txid});
    json(res,200,{completed:true,result});return;
   }
   json(res,404,{error:"Route not found."});
  }catch(error){const status=Number.isInteger(error?.status)?error.status:502;json(res,status,{error:error instanceof Error?error.message:"Request failed.",requestId});}
 });
 return server;
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){
 const apiKey=process.env.PI_API_KEY,allowedOrigin=process.env.APP_ORIGIN,port=Number(process.env.PORT??8787);
 const server=createPiPlatformBackend({apiKey,allowedOrigin});
 server.listen(port,"0.0.0.0",()=>process.stdout.write("Pi Sandbox backend listening on "+port+"\n"));
}
