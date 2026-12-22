import {describe, expect, it} from "vitest";
import {discoverModules} from "../src/core/discovery";
import {checkCompatibility} from "../src/core/compatibility";
import {PermissionManager} from "../src/sdk/permissions";
import {ModuleRegistry} from "../src/core/registry";
import {smartFormsManifest} from "../src/modules/smart-forms";
import {evidenceManifest} from "../src/modules/evidence-packager";
const entries = [
 {manifest: smartFormsManifest, status: "automated-checks-passed" as const},
 {manifest: evidenceManifest, status: "submitted" as const}
];
describe("module discovery",()=>{
 it("searches IDs, names and descriptions without mutating source entries",()=>{
  expect(discoverModules(entries,{query:"smart"}).map(x=>x.manifest.id)).toEqual([smartFormsManifest.id]);
  const result=discoverModules(entries); result[0]!.manifest.name="Changed";
  expect(entries.some(x=>x.manifest.name==="Changed")).toBe(false);
 });
 it("filters by host target and review state",()=>{
  expect(discoverModules(entries,{target:"pi-browser"})).toHaveLength(2);
  expect(discoverModules(entries,{status:"submitted"})).toHaveLength(1);
 });
 it("returns stable alphabetical ordering",()=>expect(discoverModules(entries).map(x=>x.manifest.name)).toEqual([...entries].map(x=>x.manifest.name).sort()));
});
describe("compatibility engine",()=>{
 const host={id:"standard-web" as const,apiVersion:1,allowedPermissions:new Set(["local-storage"] as const),networkAccess:false};
 it("accepts a matching profile",()=>expect(checkCompatibility(smartFormsManifest,host).compatible).toBe(true));
 it("reports unsupported target, API, permission and network requirements",()=>{
  const report=checkCompatibility({...smartFormsManifest,targets:["pi-browser"],apiVersion:2,permissions:["clipboard-read"],networkAccess:true},host);
  expect(report.compatible).toBe(false); expect(report.reasons).toHaveLength(4);
 });
});
describe("permission manager",()=>{
 it("denies by default and records explicit grant and revoke",()=>{
  const manager=new PermissionManager(new Set(["local-storage"]));
  expect(manager.isGranted("local-storage")).toBe(false);
  expect(manager.request("local-storage",true).reason).toBe("user-granted");
  expect(manager.isGranted("local-storage")).toBe(true);
  expect(manager.revoke("local-storage").reason).toBe("revoked");
  expect(manager.isGranted("local-storage")).toBe(false);
 });
 it("rejects permissions outside the host allowlist",()=>{
  const manager=new PermissionManager(new Set(["local-storage"]));
  expect(()=>manager.request("clipboard-read",true)).toThrow(/Unsupported permission/);
 });
});

describe("permission audit trail",()=>{
 it("retains every grant, denial and revocation in sequence",()=>{
  const manager=new PermissionManager(new Set(["local-storage"]));
  manager.request("local-storage",true);
  manager.request("local-storage",false);
  manager.request("local-storage",true);
  manager.revoke("local-storage");
  expect(manager.auditLog().map(x=>x.reason)).toEqual(["user-granted","user-denied","user-granted","revoked"]);
  expect(manager.auditLog().map(x=>x.sequence)).toEqual([1,2,3,4]);
  expect(manager.snapshot()).toHaveLength(1);
  expect(manager.snapshot()[0]?.reason).toBe("revoked");
  expect(manager.isGranted("local-storage")).toBe(false);
 });
 it("rejects revocation of permissions outside the host allowlist",()=>{
  const manager=new PermissionManager(new Set(["local-storage"]));
  expect(()=>manager.revoke("clipboard-write")).toThrow(/Unsupported permission/);
 });
 it("returns defensive copies of audit records",()=>{
  const manager=new PermissionManager(new Set(["local-storage"]));
  manager.request("local-storage",true);
  const log=manager.auditLog();log[0]!.reason="revoked";
  expect(manager.auditLog()[0]?.reason).toBe("user-granted");
 });
});
describe("registry record integrity",()=>{
 it("rejects malformed artifact digests",()=>{
  const registry=new ModuleRegistry({supportedTargets:new Set(["standard-web"]),allowedPermissions:new Set(["local-storage"])});
  expect(()=>registry.register({manifest:smartFormsManifest,status:"submitted",artifactSha256:"not-a-sha256"})).toThrow(/artifact SHA-256/);
 });
 it("sorts equal-name entries by stable module ID",()=>{
  const registry=new ModuleRegistry({supportedTargets:new Set(["standard-web"]),allowedPermissions:new Set(["local-storage"])});
  const a={...smartFormsManifest,id:"vendor.alpha"};
  const b={...smartFormsManifest,id:"vendor.beta"};
  registry.register({manifest:b,status:"submitted"});
  registry.register({manifest:a,status:"submitted"});
  expect(registry.list().map(x=>x.manifest.id)).toEqual(["vendor.alpha","vendor.beta"]);
 });
});
