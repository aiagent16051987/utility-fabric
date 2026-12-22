import {describe, expect, it} from "vitest";
import {discoverModules} from "../src/core/discovery";
import {checkCompatibility} from "../src/core/compatibility";
import {PermissionManager} from "../src/sdk/permissions";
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
