import type {ModuleRegistration} from "./types";
export interface ReleaseEvidence {commit:string;artifactSha256:string;testsPassed:number;testsTotal:number;securityAuditPassed:boolean;buildPassed:boolean;}
export interface ReviewRecord {reviewer:string;decision:"approved"|"rejected";reason:string;timestamp:number;}
export class ReleasePipeline {
 private readonly records=new Map<string,{registration:ModuleRegistration;evidence?:ReleaseEvidence;review?:ReviewRecord}>();
 submit(registration:ModuleRegistration):void {if(registration.status!=="submitted")throw new Error("New submissions must start in submitted state.");if(!registration.sourceUrl)throw new Error("A source reference is required.");if(this.records.has(registration.manifest.id))throw new Error("Module already has an active submission.");this.records.set(registration.manifest.id,{registration:structuredClone(registration)});}
 recordAutomatedChecks(id:string,evidence:ReleaseEvidence):void {
  const record=this.require(id);if(record.registration.status!=="submitted")throw new Error("Automated checks can only be recorded for submitted modules.");
  if(!/^[a-f0-9]{40}$/.test(evidence.commit)||!/^[a-f0-9]{64}$/.test(evidence.artifactSha256))throw new Error("Invalid commit or artifact digest.");
  if(!Number.isInteger(evidence.testsPassed)||!Number.isInteger(evidence.testsTotal)||evidence.testsTotal<1||evidence.testsPassed!==evidence.testsTotal||!evidence.securityAuditPassed||!evidence.buildPassed)throw new Error("Release evidence gate failed.");
  record.evidence=structuredClone(evidence);record.registration={...record.registration,status:"automated-checks-passed",artifactSha256:evidence.artifactSha256};
 }
 recordHumanReview(id:string,review:ReviewRecord):void {const record=this.require(id);if(record.registration.status!=="automated-checks-passed"||!record.evidence)throw new Error("Human review requires passing automated evidence.");if(review.reviewer.trim().length<2||review.reason.trim().length<10||!Number.isFinite(review.timestamp)||review.timestamp<=0||!(review.decision==="approved"||review.decision==="rejected"))throw new Error("Reviewer identity, valid decision, timestamp and substantive reason are required.");if(review.decision==="approved")record.registration={...record.registration,status:"reviewed"};record.review={...review};}
 get(id:string){const record=this.require(id);return structuredClone(record);}
 private require(id:string){const record=this.records.get(id);if(!record)throw new Error(`Unknown submission: ${id}`);return record;}
}
