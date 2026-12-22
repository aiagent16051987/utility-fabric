import {describe,expect,it} from "vitest";
import {resolveDependencies,satisfies} from "../src/core/dependency-resolver";
import {ReleasePipeline} from "../src/core/release-pipeline";
import {smartFormsManifest} from "../src/modules/smart-forms";
const modules=[
 {id:"app.shell",version:"1.0.0",dependencies:[{id:"lib.core",range:"^1.2.0"}]},
 {id:"lib.core",version:"1.2.0"},
 {id:"lib.core",version:"1.5.0"},
 {id:"lib.core",version:"2.0.0"}
];
describe("dependency resolver",()=>{
 it("selects the highest compatible dependency and orders dependencies first",()=>{
  const result=resolveDependencies("app.shell",modules);
  expect(result.errors).toEqual([]);
  expect(result.order.map(x=>x.id+"@"+x.version)).toEqual(["lib.core@1.5.0","app.shell@1.0.0"]);
 });
 it("supports exact, caret and tilde version ranges",()=>{
  expect(satisfies("1.4.2","^1.2.0")).toBe(true);
  expect(satisfies("1.4.2","~1.2.0")).toBe(false);
  expect(satisfies("1.2.8","~1.2.0")).toBe(true);
  expect(satisfies("1.2.0","1.2.0")).toBe(true);
 });
 it("rejects missing dependencies and cycles",()=>{
  expect(resolveDependencies("missing",[]).errors[0]).toMatch(/Missing dependency/);
  const cycle=[{id:"a.root",version:"1.0.0",dependencies:[{id:"b.core",range:"*"}]},{id:"b.core",version:"1.0.0",dependencies:[{id:"a.root",range:"*"}]}];
  expect(resolveDependencies("a.root",cycle).errors.join(" ")).toMatch(/cycle/i);
 });
 it("rejects conflicting constraints on the same dependency",()=>{
  const graph=[{id:"root.app",version:"1.0.0",dependencies:[{id:"lib.core",range:"^1.0.0"},{id:"lib.core",range:"^2.0.0"}]},{id:"lib.core",version:"1.5.0"},{id:"lib.core",version:"2.1.0"}];
  expect(resolveDependencies("root.app",graph).errors.join(" ")).toMatch(/Conflicting dependency ranges/);
 });
});
describe("release evidence pipeline",()=>{
 const submission=()=>({manifest:smartFormsManifest,status:"submitted" as const,sourceUrl:"https://github.com/example/module"});
 const evidence={commit:"a".repeat(40),artifactSha256:"b".repeat(64),testsPassed:12,testsTotal:12,securityAuditPassed:true,buildPassed:true};
 it("requires passing evidence before human review",()=>{
  const pipeline=new ReleasePipeline();pipeline.submit(submission());
  expect(()=>pipeline.recordHumanReview(smartFormsManifest.id,{reviewer:"Reviewer",decision:"approved",reason:"Reviewed source and threat boundaries.",timestamp:1})).toThrow(/passing automated evidence/);
  pipeline.recordAutomatedChecks(smartFormsManifest.id,evidence);
  pipeline.recordHumanReview(smartFormsManifest.id,{reviewer:"Reviewer",decision:"approved",reason:"Reviewed source and threat boundaries.",timestamp:1});
  expect(pipeline.get(smartFormsManifest.id).registration.status).toBe("reviewed");
 });
 it("rejects partial test evidence and invalid digests",()=>{
  const pipeline=new ReleasePipeline();pipeline.submit(submission());
  expect(()=>pipeline.recordAutomatedChecks(smartFormsManifest.id,{...evidence,testsPassed:11})).toThrow(/evidence gate/);
  expect(()=>pipeline.recordAutomatedChecks(smartFormsManifest.id,{...evidence,artifactSha256:"invalid"})).toThrow(/digest/);
 });
 it("does not elevate rejected human review to reviewed",()=>{
  const pipeline=new ReleasePipeline();pipeline.submit(submission());pipeline.recordAutomatedChecks(smartFormsManifest.id,evidence);
  pipeline.recordHumanReview(smartFormsManifest.id,{reviewer:"Reviewer",decision:"rejected",reason:"Source review found unresolved risk.",timestamp:1});
  expect(pipeline.get(smartFormsManifest.id).registration.status).toBe("automated-checks-passed");
  expect(pipeline.get(smartFormsManifest.id).review?.decision).toBe("rejected");
 });
});
