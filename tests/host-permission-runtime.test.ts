import {describe,expect,it} from "vitest";
import {ModuleRegistry} from "../src/core/registry";
import {HostRuntime} from "../src/sdk/host";
import {PermissionManager} from "../src/sdk/permissions";
import {localPreferences,localPreferencesManifest} from "../src/modules/local-preferences";

const policy={supportedTargets:new Set(["standard-web"] as const),allowedPermissions:new Set(["local-storage"] as const)};

describe("host-enforced Local Preferences capability",()=>{
 it("denies storage access until explicit host consent",async()=>{
  const registry=new ModuleRegistry(policy);
  registry.register({manifest:localPreferencesManifest,status:"reviewed"});
  const permissions=new PermissionManager(policy.allowedPermissions);
  const storage={get:()=>null,set:()=>{},remove:()=>{}};
  const host=new HostRuntime(registry,{permissions:permissions.granted(),storage});
  host.registerBundled(localPreferences);
  await expect(host.execute(localPreferencesManifest.id,{operation:"get",key:"demo"})).rejects.toThrow(/permission denied/i);
 });
 it("allows bounded storage operations after grant and denies them after revoke",async()=>{
  const registry=new ModuleRegistry(policy);
  registry.register({manifest:localPreferencesManifest,status:"reviewed"});
  const permissions=new PermissionManager(policy.allowedPermissions);
  const values=new Map<string,string>();
  const storage={get:(key:string)=>values.get(key)??null,set:(key:string,value:string)=>{values.set(key,value);},remove:(key:string)=>{values.delete(key);}};
  permissions.request("local-storage",true);
  const grantedHost=new HostRuntime(registry,{permissions:permissions.granted(),storage});
  grantedHost.registerBundled(localPreferences);
  await expect(grantedHost.execute(localPreferencesManifest.id,{operation:"set",key:"demo",value:"saved"})).resolves.toEqual({value:"saved"});
  await expect(grantedHost.execute(localPreferencesManifest.id,{operation:"get",key:"demo"})).resolves.toEqual({value:"saved"});
  permissions.revoke("local-storage");
  const revokedHost=new HostRuntime(registry,{permissions:permissions.granted(),storage});
  revokedHost.registerBundled(localPreferences);
  await expect(revokedHost.execute(localPreferencesManifest.id,{operation:"get",key:"demo"})).rejects.toThrow(/permission denied/i);
 });
 it("rejects invalid keys and oversized values",()=>{
  const context={grantedPermissions:new Set(["local-storage"] as const),storage:{get:()=>null,set:()=>{},remove:()=>{}}};
  expect(()=>localPreferences.execute({operation:"get",key:"../secret"},context)).toThrow(/safe characters/);
  expect(()=>localPreferences.execute({operation:"set",key:"demo",value:"x".repeat(10_001)},context)).toThrow(/10,000/);
 });
});
