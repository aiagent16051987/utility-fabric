import {ModuleRegistry} from "./core/registry";
import {discoverModules} from "./core/discovery";
import {checkCompatibility} from "./core/compatibility";
import {PermissionManager} from "./sdk/permissions";
import {HostRuntime} from "./sdk/host";
import type {ModuleRegistration} from "./core/types";
import {smartForms,smartFormsManifest} from "./modules/smart-forms";
import {evidencePackager,evidenceManifest} from "./modules/evidence-packager";
import {localization,localizationManifest} from "./modules/localization";
import {createPiPassportPanel} from "./modules/pi-passport-ui";
import {createPiSandboxPanel} from "./modules/pi-sandbox-panel";
import {createPiSignInPanel} from "./modules/pi-sign-in-panel";
import {createPiMainnetAuthPanel} from "./modules/pi-mainnet-auth-panel";
import {createLocalAiPanel} from "./modules/local-ai-panel";
import {createModuleWorkspacePanel} from "./modules/module-workspace-panel";
import {localPreferences,localPreferencesManifest,type LocalPreferenceInput,type LocalPreferenceResult} from "./modules/local-preferences";
import "./style.css";
const policy={supportedTargets:new Set(["standard-web","pi-browser","solohost"] as const),allowedPermissions:new Set(["local-storage","clipboard-read","clipboard-write"] as const)};
const registry=new ModuleRegistry(policy);
const registrations:ModuleRegistration[]=[
 {manifest:smartFormsManifest,status:"automated-checks-passed",sourceUrl:"src/modules/smart-forms.ts"},
 {manifest:evidenceManifest,status:"automated-checks-passed",sourceUrl:"src/modules/evidence-packager.ts"},
 {manifest:localizationManifest,status:"automated-checks-passed",sourceUrl:"src/modules/localization.ts"},
 {manifest:localPreferencesManifest,status:"automated-checks-passed",sourceUrl:"src/modules/local-preferences.ts"}
];
registrations.forEach(r=>registry.register(r));
const permissionManager=new PermissionManager(policy.allowedPermissions);
function createHostRuntime(){
 const host=new HostRuntime(registry,{permissions:permissionManager.granted(),storage:{
  get:(key)=>localStorage.getItem("utility-fabric."+localPreferencesManifest.id+"."+key),
  set:(key,value)=>localStorage.setItem("utility-fabric."+localPreferencesManifest.id+"."+key,value),
  remove:(key)=>localStorage.removeItem("utility-fabric."+localPreferencesManifest.id+"."+key)
 }});
 host.registerBundled(localPreferences);
 return host;
}
const root=document.querySelector<HTMLDivElement>("#app");if(!root)throw new Error("Application root not found.");const app:HTMLDivElement=root;
let locale:"en"|"ur"="en";
function el<K extends keyof HTMLElementTagNameMap>(tag:K,cls?:string,text?:string){const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;}
async function render(){
 const i18n=await localization.execute({locale},{grantedPermissions:new Set()});
 document.documentElement.lang=locale;document.documentElement.dir=i18n.direction;
 app.replaceChildren();
 const header=el("header","topbar"),brand=el("div"),eyebrow=el("p","eyebrow","OPEN MODULAR INFRASTRUCTURE"),h1=el("h1",undefined,i18n.messages.title),lang=el("button","secondary",locale==="en"?"اردو":"English");
 brand.append(eyebrow,h1);header.append(brand,lang);app.append(header);
 const main=el("main"),intro=el("section","intro"),status=el("span","status","FREE CORE TOOLS · OPTIONAL PI SIGN-IN"),h2=el("h2",undefined,"Reusable utilities. Explicit permissions. Verifiable releases."),desc=el("p",undefined,"Run practical tools, discover compatible modules and package evidence in one local-first workspace.");intro.append(status,h2,desc);main.append(intro);
 const grid=el("section","grid"),formPanel=el("article","panel"),formEyebrow=el("p","eyebrow","MODULE 01"),formTitle=el("h3",undefined,i18n.messages.smartForms),formDesc=el("p",undefined,"Test a reusable form schema with local validation. Nothing is submitted to a server."),emailLabel=el("label",undefined,"Sample email address"),email=el("input") as HTMLInputElement;email.type="email";email.id="email";email.placeholder="name@example.com";emailLabel.append(email);
 const updatesLabel=el("label"),updates=el("input") as HTMLInputElement;updates.type="checkbox";updates.id="updates";updatesLabel.append(updates,document.createTextNode(" Include optional updates field"));
 const topicLabel=el("label",undefined,"Update topic"),topic=el("input") as HTMLInputElement;topic.type="text";topic.placeholder="e.g. developer tools";topicLabel.append(topic);topicLabel.hidden=true;
 const validate=el("button",undefined,"Validate form"),formResult=el("p","result");formResult.setAttribute("aria-live","polite");formPanel.append(formEyebrow,formTitle,formDesc,emailLabel,updatesLabel,topicLabel,validate,formResult);
 const formSchema=[{name:"email",label:"Email",type:"email" as const,required:true},{name:"updateTopic",label:"Update topic",required:true,visibleWhen:{field:"updates",equals:true}}];
 updates.addEventListener("change",async()=>{const preview=await smartForms.execute({fields:formSchema,values:{email:email.value,updates:updates.checked,updateTopic:topic.value}},{grantedPermissions:new Set()});topicLabel.hidden=!preview.visibleFields.includes("updateTopic");});
 const evidencePanel=el("article","panel"),evEyebrow=el("p","eyebrow","MODULE 02"),evTitle=el("h3",undefined,i18n.messages.evidence),evDesc=el("p",undefined,"Generate a SHA-256 digest for a text record in your browser."),evLabel=el("label",undefined,"Evidence text"),area=el("textarea") as HTMLTextAreaElement;area.rows=4;area.value="Utility Fabric initial evidence sample.";evLabel.append(area);const hash=el("button",undefined,"Create integrity hash"),hashResult=el("pre","result"),note=el("small",undefined,"Hash integrity is not proof that the underlying statement is true.");evidencePanel.append(evEyebrow,evTitle,evDesc,evLabel,hash,hashResult,note);grid.append(formPanel,evidencePanel);main.append(grid);
 const registryPanel=el("section","panel registry"),regEyebrow=el("p","eyebrow","REGISTRY SNAPSHOT"),regTitle=el("h3",undefined,"Enabled modules"),list=el("div");for(const item of registry.list()){const row=el("div","module-row"),name=el("strong",undefined,item.manifest.name),version=el("span",undefined,item.manifest.version),tag=el("span","tag",item.status);row.append(name,version,tag);list.append(row);}const fine=el("p","fine","“Automated checks passed” is not an independent security certification.");registryPanel.append(regEyebrow,regTitle,list,fine);main.append(registryPanel);
 const discoveryPanel=el("section","panel registry"),discoveryEyebrow=el("p","eyebrow","MODULE DISCOVERY"),discoveryTitle=el("h3",undefined,"Find compatible utilities"),search=el("input") as HTMLInputElement;search.type="search";search.placeholder="Search module name, ID or description";search.setAttribute("aria-label","Search modules");
 const target=el("select") as HTMLSelectElement;target.setAttribute("aria-label","Host target");for(const [value,label] of [["standard-web","Standard web"],["pi-browser","Pi Browser"],["solohost","SoloHost"]]){const option=el("option",undefined,label) as HTMLOptionElement;option.value=value;target.append(option);}
 const discoveryResults=el("div","discovery-results");discoveryPanel.append(discoveryEyebrow,discoveryTitle,search,target,discoveryResults);const sandboxMode=new URLSearchParams(window.location.search).get("sandbox")==="1";main.append(discoveryPanel,createLocalAiPanel(registry.list().map(item=>({id:item.manifest.id,title:item.manifest.name,description:item.manifest.description}))),createModuleWorkspacePanel(registry.list()),createPiSignInPanel(),sandboxMode?createPiSandboxPanel():createPiMainnetAuthPanel(),createPiPassportPanel());
 const permissionPanel=el("section","panel registry"),permissionEyebrow=el("p","eyebrow","HOST PERMISSIONS"),permissionTitle=el("h3",undefined,"Permission controls"),permissionNote=el("p","fine","Permissions are denied until explicitly granted. The bundled Local Preferences module receives host storage only while local-storage is granted. Consent is held in memory and resets after refresh."),permissionRows=el("div");
 permissionPanel.append(permissionEyebrow,permissionTitle,permissionNote,permissionRows);const preferenceLabel=el("label",undefined,"Local Preferences test value"),preferenceInput=el("input") as HTMLInputElement;preferenceInput.value="Pi Utility Fabric permission test";preferenceLabel.append(preferenceInput);const preferenceTest=el("button",undefined,"Test granted storage permission"),preferenceResult=el("p","result");preferenceResult.setAttribute("aria-live","polite");permissionPanel.append(preferenceLabel,preferenceTest,preferenceResult);preferenceTest.addEventListener("click",async()=>{preferenceTest.disabled=true;try{const host=createHostRuntime();await host.execute<LocalPreferenceInput,LocalPreferenceResult>(localPreferencesManifest.id,{operation:"set",key:"permission-demo",value:preferenceInput.value});const result=await host.execute<LocalPreferenceInput,LocalPreferenceResult>(localPreferencesManifest.id,{operation:"get",key:"permission-demo"});preferenceResult.textContent="HostRuntime storage read: "+(result.value??"(empty)");}catch(error){preferenceResult.textContent=error instanceof Error?error.message:"Permission test failed.";}finally{preferenceTest.disabled=false;}});main.append(permissionPanel);const footer=el("footer");footer.append(document.createTextNode("Utility Fabric · Open community project · v0.1.0 · "));const privacy=el("a",undefined,"Privacy policy");const basePath=window.location.pathname.endsWith("/")?window.location.pathname:window.location.pathname+"/";privacy.href=basePath+"privacy.html";privacy.rel="noopener";footer.append(privacy);app.append(main,footer);
 function drawDiscovery(){discoveryResults.replaceChildren();const found=discoverModules(registry.list(),{query:search.value,target:target.value as "standard-web"|"pi-browser"|"solohost"});if(!found.length){discoveryResults.append(el("p","fine","No modules match these filters."));return;}for(const item of found){const profile={id:target.value as "standard-web"|"pi-browser"|"solohost",apiVersion:1,allowedPermissions:policy.allowedPermissions,networkAccess:false};const report=checkCompatibility(item.manifest,profile);const card=el("article","discovery-item"),name=el("strong",undefined,item.manifest.name),id=el("small",undefined,item.manifest.id+" · v"+item.manifest.version),description=el("p",undefined,item.manifest.description),compat=el("span",report.compatible?"compat-ok":"compat-no",report.compatible?"Compatible with selected host":"Not compatible");card.append(name,id,description,compat);if(report.reasons.length)card.append(el("p","fine",report.reasons.join(" ")));discoveryResults.append(card);}}
 function drawPermissions(){permissionRows.replaceChildren();for(const permission of policy.allowedPermissions){const row=el("div","permission-row"),name=el("code",undefined,permission),state=el("span","fine",permissionManager.isGranted(permission)?"Granted":"Denied"),action=el("button","secondary",permissionManager.isGranted(permission)?"Revoke":"Grant");action.addEventListener("click",()=>{if(permissionManager.isGranted(permission))permissionManager.revoke(permission);else permissionManager.request(permission,window.confirm("Grant "+permission+" to this host demo?"));drawPermissions();});row.append(name,state,action);permissionRows.append(row);}}
 drawDiscovery();drawPermissions();search.addEventListener("input",drawDiscovery);target.addEventListener("change",drawDiscovery);
 lang.addEventListener("click",()=>{locale=locale==="en"?"ur":"en";void render();});
 validate.addEventListener("click",async()=>{const result=await smartForms.execute({fields:formSchema,values:{email:email.value,updates:updates.checked,updateTopic:topic.value}},{grantedPermissions:new Set()});formResult.textContent=result.valid?"Valid input. Visible fields: "+result.visibleFields.join(", "):Object.values(result.errors).join(" ");});
 hash.addEventListener("click",async()=>{hash.disabled=true;hashResult.textContent="Computing…";try{const result=await evidencePackager.execute({files:[{name:"evidence.txt",content:area.value}]},{grantedPermissions:new Set()});hashResult.textContent=result.items[0]?.sha256??"No digest generated.";}catch(error){hashResult.textContent=error instanceof Error?error.message:"Digest failed.";}finally{hash.disabled=false;}});
}
render();