import {describe,expect,it} from "vitest";
import {validateManifest} from "../src/core/manifest";
import {evaluatePolicy} from "../src/core/policy";
import {ModuleRegistry} from "../src/core/registry";
import {HostRuntime} from "../src/sdk/host";
import {smartForms,smartFormsManifest} from "../src/modules/smart-forms";
import {localization} from "../src/modules/localization";
import {evidencePackager} from "../src/modules/evidence-packager";
import type {FabricModule} from "../src/core/types";
const policy={supportedTargets:new Set(["standard-web"] as const),allowedPermissions:new Set(["local-storage"] as const)};
describe("manifest and registry",()=>{
 it("accepts first-party manifest",()=>expect(validateManifest(smartFormsManifest)).toBe(true));
 it("rejects network-enabled manifests",()=>expect(validateManifest({...smartFormsManifest,networkAccess:true})).toBe(false));
 it("rejects unknown manifest properties",()=>expect(validateManifest({...smartFormsManifest,remoteEntry:"https://example.invalid/plugin.js"})).toBe(false));
 it("rejects duplicate permissions and targets",()=>expect(validateManifest({...smartFormsManifest,permissions:["local-storage","local-storage"]})).toBe(false));
 it("rejects unsafe entry identifiers",()=>expect(validateManifest({...smartFormsManifest,entry:"../remote.js"})).toBe(false));
 it("rejects invalid semantic versions and oversized descriptions",()=>expect(validateManifest({...smartFormsManifest,version:"01.0.0"})).toBe(false));
 it("rejects unsupported permissions",()=>expect(evaluatePolicy({...smartFormsManifest,permissions:["clipboard-read"]},policy).some(x=>x.includes("Permission not granted"))).toBe(true));
 it("rejects duplicate module IDs",()=>{const r=new ModuleRegistry(policy);const entry={manifest:smartFormsManifest,status:"reviewed" as const};r.register(entry);expect(()=>r.register(entry)).toThrow(/Duplicate module id/);});
 it("does not expose mutable registry state",()=>{const r=new ModuleRegistry(policy);r.register({manifest:smartFormsManifest,status:"submitted"});const item=r.get(smartFormsManifest.id)!;item.manifest.name="Tampered";expect(r.get(smartFormsManifest.id)?.manifest.name).toBe("Smart Forms");});
});
describe("host integration SDK",()=>{
 it("runs only explicitly bundled modules",async()=>{const r=new ModuleRegistry(policy);r.register({manifest:smartFormsManifest,status:"automated-checks-passed"});const host=new HostRuntime(r,{permissions:new Set()});host.registerBundled(smartForms);await expect(host.execute(smartFormsManifest.id,{fields:[],values:{}})).resolves.toMatchObject({valid:true});});
 it("rejects modules not explicitly bundled",async()=>{const r=new ModuleRegistry(policy);const host=new HostRuntime(r,{permissions:new Set()});await expect(host.execute("missing",{})).rejects.toThrow(/not explicitly bundled/);});
 it("rejects a bundled module whose metadata is not registered",()=>{const r=new ModuleRegistry(policy);const host=new HostRuntime(r,{permissions:new Set()});expect(()=>host.registerBundled(smartForms)).toThrow(/must be registered/);});
 it("rejects bundled code whose permissions differ from registry metadata",()=>{const r=new ModuleRegistry(policy);r.register({manifest:smartFormsManifest,status:"reviewed"});const host=new HostRuntime(r,{permissions:new Set(["local-storage"])});const altered={...smartForms,manifest:{...smartFormsManifest,permissions:["local-storage" as const]}};expect(()=>host.registerBundled(altered)).toThrow(/exactly match/);});
 it("does not expose mutable permission-set methods to module code",async()=>{const r=new ModuleRegistry(policy);r.register({manifest:smartFormsManifest,status:"reviewed"});const probe:FabricModule<unknown,{addType:string}>={manifest:smartFormsManifest,execute(_input,context){return{addType:typeof (context.grantedPermissions as ReadonlySet<string>&{add?:unknown}).add};}};const host=new HostRuntime(r,{permissions:new Set(["local-storage"])});host.registerBundled(probe);await expect(host.execute(smartFormsManifest.id,{})).resolves.toEqual({addType:"undefined"});});

 it("exposes only permissions declared by the module even when the host grants more",async()=>{
  const r=new ModuleRegistry(policy);r.register({manifest:smartFormsManifest,status:"reviewed"});
  let observed:string[]=[];
  const probe:FabricModule<unknown,{permissions:string[];hasStorage:boolean}>={manifest:smartFormsManifest,execute(_input,context){observed=[...context.grantedPermissions];return{permissions:observed,hasStorage:!!context.storage};}};
  const host=new HostRuntime(r,{permissions:new Set(["local-storage"]),storage:{get:()=>null,set:()=>{},remove:()=>{}}});
  host.registerBundled(probe);
  await expect(host.execute(smartFormsManifest.id,{})).resolves.toEqual({permissions:[],hasStorage:false});
  expect(observed).toEqual([]);
 });
 it("provides storage only when local-storage is declared and granted",async()=>{
  const manifest={...smartFormsManifest,permissions:["local-storage" as const]};
  const r=new ModuleRegistry(policy);r.register({manifest,status:"reviewed"});
  const probe:FabricModule<unknown,{hasStorage:boolean}>={manifest,execute(_input,context){return{hasStorage:!!context.storage};}};
  const storage={get:()=>null,set:()=>{},remove:()=>{}};
  const host=new HostRuntime(r,{permissions:new Set(["local-storage"]),storage});host.registerBundled(probe);
  await expect(host.execute(manifest.id,{})).resolves.toEqual({hasStorage:true});
 });
\n it("enforces declared host permissions",async()=>{const m={...smartForms,manifest:{...smartFormsManifest,permissions:["local-storage" as const]}};const r=new ModuleRegistry(policy);r.register({manifest:m.manifest,status:"automated-checks-passed"});const host=new HostRuntime(r,{permissions:new Set()});host.registerBundled(m);await expect(host.execute(m.manifest.id,{fields:[],values:{}})).rejects.toThrow(/permission denied/i);});
});
describe("Smart Forms",()=>{
 it("reports missing required values",async()=>{const r=await smartForms.execute({fields:[{name:"email",label:"Email",required:true,type:"email"}],values:{email:""}},{grantedPermissions:new Set()});expect(r.valid).toBe(false);expect(r.errors.email).toBe("This field is required.");});
 it("hides conditional fields when condition is false",async()=>{const r=await smartForms.execute({fields:[{name:"updates",label:"Updates"},{name:"email",label:"Email",visibleWhen:{field:"updates",equals:true}}],values:{updates:false}},{grantedPermissions:new Set()});expect(r.visibleFields).toEqual(["updates"]);});
 it("rejects malformed email",async()=>{const r=await smartForms.execute({fields:[{name:"email",label:"Email",type:"email"}],values:{email:"bad"}},{grantedPermissions:new Set()});expect(r.valid).toBe(false);});
 it("rejects non-finite numbers",async()=>{const r=await smartForms.execute({fields:[{name:"count",label:"Count",type:"number"}],values:{count:Infinity}},{grantedPermissions:new Set()});expect(r.valid).toBe(false);});
});
describe("Evidence Packager",()=>{
 it("produces the standard SHA-256 digest for supplied bytes",async()=>{const result=await evidencePackager.execute({files:[{name:"abc.txt",content:"abc"}]},{grantedPermissions:new Set()});expect(result.items[0]?.sha256).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");});
 it("sorts evidence entries by filename",async()=>{const result=await evidencePackager.execute({files:[{name:"z.txt",content:"z"},{name:"a.txt",content:"a"}]},{grantedPermissions:new Set()});expect(result.items.map(x=>x.name)).toEqual(["a.txt","z.txt"]);});
});
describe("Localization",()=>{it("marks Urdu as right-to-left",async()=>expect((await localization.execute({locale:"ur"},{grantedPermissions:new Set()})).direction).toBe("rtl"));});
