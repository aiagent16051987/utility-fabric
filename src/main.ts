import {ModuleRegistry} from "./core/registry";
import type {ModuleRegistration} from "./core/types";
import {smartForms,smartFormsManifest} from "./modules/smart-forms";
import {evidencePackager,evidenceManifest} from "./modules/evidence-packager";
import {localization,localizationManifest} from "./modules/localization";
import "./style.css";
const policy={supportedTargets:new Set(["standard-web","pi-browser","solohost"] as const),allowedPermissions:new Set(["local-storage","clipboard-read","clipboard-write"] as const)};
const registry=new ModuleRegistry(policy);
const registrations:ModuleRegistration[]=[
 {manifest:smartFormsManifest,status:"automated-checks-passed",sourceUrl:"src/modules/smart-forms.ts"},
 {manifest:evidenceManifest,status:"automated-checks-passed",sourceUrl:"src/modules/evidence-packager.ts"},
 {manifest:localizationManifest,status:"automated-checks-passed",sourceUrl:"src/modules/localization.ts"}
];
registrations.forEach(r=>registry.register(r));
const root=document.querySelector<HTMLDivElement>("#app");if(!root)throw new Error("Application root not found.");const app:HTMLDivElement=root;
let locale:"en"|"ur"="en";
function el<K extends keyof HTMLElementTagNameMap>(tag:K,cls?:string,text?:string){const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;}
async function render(){
 const i18n=await localization.execute({locale},{grantedPermissions:new Set()});
 document.documentElement.lang=locale;document.documentElement.dir=i18n.direction;
 app.replaceChildren();
 const header=el("header","topbar"),brand=el("div"),eyebrow=el("p","eyebrow","OPEN MODULAR INFRASTRUCTURE"),h1=el("h1",undefined,i18n.messages.title),lang=el("button","secondary",locale==="en"?"اردو":"English");
 brand.append(eyebrow,h1);header.append(brand,lang);app.append(header);
 const main=el("main"),intro=el("section","intro"),status=el("span","status","LOCAL DEMO · NO WALLET REQUIRED"),h2=el("h2",undefined,"Reusable utilities. Explicit permissions. Verifiable releases."),desc=el("p",undefined,"Host applications opt in to the SDK. Modules do not silently inject into other apps.");intro.append(status,h2,desc);main.append(intro);
 const grid=el("section","grid"),formPanel=el("article","panel"),formEyebrow=el("p","eyebrow","MODULE 01"),formTitle=el("h3",undefined,i18n.messages.smartForms),formDesc=el("p",undefined,"Validate structured input and apply conditional visibility rules."),emailLabel=el("label",undefined,"Email address"),email=el("input") as HTMLInputElement;email.type="email";email.id="email";email.placeholder="name@example.com";emailLabel.append(email);
 const updatesLabel=el("label"),updates=el("input") as HTMLInputElement;updates.type="checkbox";updates.id="updates";updatesLabel.append(updates,document.createTextNode(" I want product updates"));
 const validate=el("button",undefined,"Validate form"),formResult=el("p","result");formResult.setAttribute("aria-live","polite");formPanel.append(formEyebrow,formTitle,formDesc,emailLabel,updatesLabel,validate,formResult);
 const evidencePanel=el("article","panel"),evEyebrow=el("p","eyebrow","MODULE 02"),evTitle=el("h3",undefined,i18n.messages.evidence),evDesc=el("p",undefined,"Generate a SHA-256 digest for a text record in your browser."),evLabel=el("label",undefined,"Evidence text"),area=el("textarea") as HTMLTextAreaElement;area.rows=4;area.value="Utility Fabric initial evidence sample.";evLabel.append(area);const hash=el("button",undefined,"Create integrity hash"),hashResult=el("pre","result"),note=el("small",undefined,"Hash integrity is not proof that the underlying statement is true.");evidencePanel.append(evEyebrow,evTitle,evDesc,evLabel,hash,hashResult,note);grid.append(formPanel,evidencePanel);main.append(grid);
 const registryPanel=el("section","panel registry"),regEyebrow=el("p","eyebrow","REGISTRY SNAPSHOT"),regTitle=el("h3",undefined,"Enabled modules"),list=el("div");for(const item of registry.list()){const row=el("div","module-row"),name=el("strong",undefined,item.manifest.name),version=el("span",undefined,item.manifest.version),tag=el("span","tag",item.status);row.append(name,version,tag);list.append(row);}const fine=el("p","fine","“Automated checks passed” is not an independent security certification.");registryPanel.append(regEyebrow,regTitle,list,fine);main.append(registryPanel);app.append(main,el("footer",undefined,"Utility Fabric · Open community project · v0.1.0"));
 lang.addEventListener("click",()=>{locale=locale==="en"?"ur":"en";void void render();});
 validate.addEventListener("click",()=>{const result=await smartForms.execute({fields:[{name:"email",label:"Email",type:"email",required:true}],values:{email:email.value}},{grantedPermissions:new Set()});formResult.textContent=result.valid?"Valid input.":Object.values(result.errors).join(" ");});
 hash.addEventListener("click",async()=>{hash.disabled=true;hashResult.textContent="Computing…";try{const result=await evidencePackager.execute({files:[{name:"evidence.txt",content:area.value}]},{grantedPermissions:new Set()});hashResult.textContent=result.items[0]?.sha256??"No digest generated.";}catch(error){hashResult.textContent=error instanceof Error?error.message:"Digest failed.";}finally{hash.disabled=false;}});
}
render();