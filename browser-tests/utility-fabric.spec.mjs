import {test,expect} from "@playwright/test";
test("dashboard and module discovery render",async({page})=>{
 await page.goto("/");
 await expect(page).toHaveTitle(/Utility Fabric/);
 await expect(page.getByRole("heading",{name:"Find compatible utilities"})).toBeVisible();
 await expect(page.locator(".discovery-results").getByText("Smart Forms",{exact:true})).toBeVisible();
 await expect(page.locator(".discovery-results").getByText("Evidence Packager",{exact:true})).toBeVisible();
});
test("search filters module catalogue",async({page})=>{
 await page.goto("/");
 const search=page.getByRole("searchbox",{name:"Search modules"});
 await search.fill("evidence");
 await expect(page.locator(".discovery-results")).toContainText("Evidence Packager");
 await expect(page.locator(".discovery-results")).not.toContainText("Smart Forms");
});
test("host target compatibility is displayed",async({page})=>{
 await page.goto("/");
 await page.getByLabel("Host target").selectOption("pi-browser");
 await expect(page.locator(".compat-ok").first()).toBeVisible();
});
test("permission controls require an explicit decision",async({page})=>{
 await page.goto("/");
 const grant=page.getByRole("button",{name:"Grant"}).first();
 page.once("dialog",dialog=>dialog.accept());
 await grant.click();
 await expect(page.locator(".permission-row").first()).toContainText("Granted");
 await page.getByRole("button",{name:"Revoke"}).first().click();
 await expect(page.locator(".permission-row").first()).toContainText("Denied");
});
test("smart form validation and evidence hashing work",async({page})=>{
 await page.goto("/");
 await page.getByRole("button",{name:"Validate form"}).click();
 await expect(page.locator(".result").first()).toContainText("required");
 await page.getByLabel("Evidence text").fill("abc");
 await page.getByRole("button",{name:"Create integrity hash"}).click();
 await expect(page.locator("pre.result")).toContainText("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
});

test("Pi Browser defaults to Mainnet SDK auth and verifies the identity",async({page})=>{
 await page.addInitScript(()=>{
  window.__piMainnetOptions=null;
  window.__piMainnetScopes=null;
  window.Pi={
   async init(options){window.__piMainnetOptions=options;},
   async nativeFeaturesList(){return [];},
   async authenticate(scopes){window.__piMainnetScopes=scopes;return {accessToken:"fake-mainnet-token-not-real-1234567890",user:{uid:"mainnet-uid",username:"mainnet-user"}};},
   createPayment(){throw new Error("Mainnet payment is not part of this app.");}
  };
 });
 await page.route("**/api/auth/verify",route=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({verified:true,uid:"mainnet-uid",username:"mainnet-user"})}));
 await page.goto("/");
 await expect(page.getByRole("heading",{name:"Authenticate with Pi"})).toBeVisible();
 await expect(page.locator(".pi-sandbox-panel")).toHaveCount(0);
 await expect(page.locator('script[src="https://sdk.minepi.com/pi-sdk.js"]')).toHaveCount(0);
 await page.getByRole("button",{name:"Authenticate in Pi Browser"}).click();
 await expect(page.locator(".pi-mainnet-auth-panel .pi-identity-card")).toContainText("mainnet-user");
 await expect(page.locator(".pi-mainnet-auth-panel")).toContainText("same-origin server verification succeeded");
 const initOptions=await page.evaluate(()=>window.__piMainnetOptions);
 const scopes=await page.evaluate(()=>window.__piMainnetScopes);
 expect(initOptions).toEqual({version:"2.0",sandbox:false});
 expect(scopes).toEqual(["username"]);
});

test("Pi Sandbox lab does not load the SDK until explicit user action",async({page})=>{
 await page.goto("/?sandbox=1");
 await expect(page.getByRole("heading",{name:"Pi Sandbox integration lab"})).toBeVisible();
 await expect(page.getByRole("button",{name:"Load & initialize Pi Sandbox SDK"})).toBeEnabled();
 await expect(page.locator('script[src="https://sdk.minepi.com/pi-sdk.js"]')).toHaveCount(0);
});
test("Pi Sandbox lab initializes, checks features, authenticates and verifies with a backend",async({page})=>{
 await page.addInitScript(()=>{
  window.__piCalls=[];
  window.Pi={
   async init(options){window.__piCalls.push(["init",options]);await new Promise(resolve=>setTimeout(resolve,75));window.__piInitFinished=true;},
   async nativeFeaturesList(){if(!window.__piInitFinished)throw new Error("Pi.init has not settled");return ["request_permission","inline_media"];},
   async authenticate(scopes,onIncomplete){window.__piCalls.push(["auth",scopes]);return {accessToken:"fake-access-token-not-real-1234567890",user:{uid:"sandbox-uid",username:"sandbox-user"}};},
   createPayment(data,callbacks){window.__piCalls.push(["payment",data]);void callbacks.onReadyForServerApproval("test-payment-001").then(()=>callbacks.onReadyForServerCompletion("test-payment-001","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"));}
  };
 });
 await page.route("https://backend.example/**",async route=>{
  const url=new URL(route.request().url());
  if(url.pathname==="/api/auth/verify")return route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({verified:true,uid:"sandbox-uid",username:"sandbox-user"})});
  if(url.pathname==="/api/payments/approve")return route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({approved:true})});
  if(url.pathname==="/api/payments/complete")return route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({completed:true})});
  return route.fulfill({status:404,contentType:"application/json",body:"{}"});
 });
 await page.goto("/?sandbox=1");
 await page.getByLabel("Your backend base URL").fill("https://backend.example");
 await page.getByRole("button",{name:"Load & initialize Pi Sandbox SDK"}).click();
 await expect(page.locator(".pi-lab-output")).toContainText("Mode: Sandbox only");
 await page.getByRole("button",{name:"Check native features"}).click();
 await expect(page.locator(".pi-lab-output")).toContainText("request_permission");
 await page.getByRole("button",{name:"Authenticate / recover incomplete payment"}).click();
 await expect(page.locator(".pi-lab-output")).toContainText("sandbox-user");
 await expect(page.locator(".pi-lab-output")).not.toContainText("fake-access-token");
 await expect(page.getByRole("button",{name:"Run 0.001 Test Pi payment"})).toBeDisabled();
 await page.getByRole("button",{name:"Verify identity with backend"}).click();
 await expect(page.locator(".pi-lab-output")).toContainText("Server-verified UID: sandbox-uid");
 await page.getByRole("button",{name:"Run 0.001 Test Pi payment"}).click();
 await expect(page.locator(".pi-lab-output")).toContainText("Sandbox payment lifecycle completed.");
 await expect(page.locator(".pi-lab-output")).toContainText("No product or real-value asset was delivered.");
});

test("local AI semantic discovery is opt-in and does not fetch a model at page load",async({page})=>{
 const modelRequests=[];
 page.on("request",request=>{if(request.url().includes("cdn.jsdelivr.net")||request.url().includes("huggingface.co"))modelRequests.push(request.url());});
 await page.goto("/?sandbox=1");
 await expect(page.getByRole("heading",{name:"Find utilities by meaning, not exact keywords"})).toBeVisible();
 await expect(page.getByRole("button",{name:"Load local AI model"})).toBeVisible();
 expect(modelRequests).toHaveLength(0);
 await expect(page.locator(".local-ai-panel")).toContainText("No generative chatbot, paid API or server inference");
});

test("Pi Sandbox payment remains disabled when backend identity does not match the authenticated account",async({page})=>{
 await page.addInitScript(()=>{window.Pi={async init(){},async nativeFeaturesList(){return [];},async authenticate(){return {accessToken:"fake-access-token-not-real-1234567890",user:{uid:"expected-uid",username:"sandbox-user"}};},createPayment(){throw new Error("Payment must not start before identity verification.");}};});
 await page.route("https://backend.example/**",route=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({verified:true,uid:"different-uid"})}));
 await page.goto("/?sandbox=1");
 await page.getByLabel("Your backend base URL").fill("https://backend.example");
 await page.getByRole("button",{name:"Load & initialize Pi Sandbox SDK"}).click();
 await page.getByRole("button",{name:"Authenticate / recover incomplete payment"}).click();
 await expect(page.getByRole("button",{name:"Run 0.001 Test Pi payment"})).toBeDisabled();
 await page.getByRole("button",{name:"Verify identity with backend"}).click();
 await expect(page.locator(".pi-sandbox-panel")).toContainText("Backend identity does not match the authenticated Pi account.");
 await expect(page.getByRole("button",{name:"Run 0.001 Test Pi payment"})).toBeDisabled();
});

test("late incomplete-payment callback blocks a newly enabled payment",async({page})=>{
 await page.addInitScript(()=>{
  window.Pi={
   async init(){},
   async nativeFeaturesList(){return [];},
   async authenticate(scopes,onIncomplete){window.__triggerIncomplete=onIncomplete;return {accessToken:"fake-access-token-not-real-1234567890",user:{uid:"sandbox-uid",username:"sandbox-user"}};},
   createPayment(){throw new Error("Payment must be blocked after incomplete payment discovery.");}
  };
 });
 await page.route("https://backend.example/**",route=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({verified:true,uid:"sandbox-uid",username:"sandbox-user"})}));
 await page.goto("/?sandbox=1");
 await page.getByLabel("Your backend base URL").fill("https://backend.example");
 await page.getByRole("button",{name:"Load & initialize Pi Sandbox SDK"}).click();
 await page.getByRole("button",{name:"Authenticate / recover incomplete payment"}).click();
 await page.getByRole("button",{name:"Verify identity with backend"}).click();
 await expect(page.getByRole("button",{name:"Run 0.001 Test Pi payment"})).toBeEnabled();
 await page.evaluate(()=>{
  window.__triggerIncomplete({
   identifier:"late-incomplete-payment",user_uid:"sandbox-uid",amount:0.001,memo:"test",metadata:{},
   direction:"user_to_app",network:"Pi Testnet",
   status:{developer_approved:false,transaction_verified:false,developer_completed:false,cancelled:false,user_cancelled:false},
   transaction:null
  });
 });
 await expect(page.getByRole("button",{name:"Run 0.001 Test Pi payment"})).toBeDisabled();
 await expect(page.locator(".pi-sandbox-panel")).toContainText("incomplete Pi payment");
});

test("HostRuntime storage capability is denied, granted and revoked through the permission UI",async({page})=>{
 await page.goto("/");
 const testButton=page.getByRole("button",{name:"Test granted storage permission"});
 await testButton.click();
 await expect(page.getByText(/Host permission denied: local-storage/)).toBeVisible();
 const localStorageRow=page.locator(".permission-row").filter({hasText:"local-storage"});
 page.once("dialog",dialog=>dialog.accept());
 await localStorageRow.getByRole("button",{name:"Grant"}).click();
 await testButton.click();
 await expect(page.getByText("HostRuntime storage read: Pi Utility Fabric permission test")).toBeVisible();
 await localStorageRow.getByRole("button",{name:"Revoke"}).click();
 await testButton.click();
 await expect(page.getByText(/Host permission denied: local-storage/)).toBeVisible();
});
