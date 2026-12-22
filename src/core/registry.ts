import {assertManifest} from "./manifest";
import {evaluatePolicy,type HostPolicy} from "./policy";
import type {ModuleRegistration} from "./types";

const validStatuses = new Set(["submitted","automated-checks-passed","reviewed"]);

export class ModuleRegistry {
  private readonly entries = new Map<string,ModuleRegistration>();
  constructor(private readonly policy:HostPolicy) {}
  register(registration:ModuleRegistration):void {
    assertManifest(registration.manifest);
    if (!validStatuses.has(registration.status)) throw new Error("Invalid module review status.");
    if (registration.sourceUrl !== undefined && (typeof registration.sourceUrl !== "string" || registration.sourceUrl.length > 500)) {
      throw new Error("Invalid module source reference.");
    }
    if (registration.artifactSha256 !== undefined && !/^[a-f0-9]{64}$/.test(registration.artifactSha256)) {
      throw new Error("Invalid artifact SHA-256 digest.");
    }
    const errors=evaluatePolicy(registration.manifest,this.policy);
    if(errors.length) throw new Error(errors.join(" "));
    if(this.entries.has(registration.manifest.id)) throw new Error(`Duplicate module id: ${registration.manifest.id}`);
    this.entries.set(registration.manifest.id,structuredClone(registration));
  }
  get(id:string):ModuleRegistration|undefined {
    const item=this.entries.get(id);
    return item?structuredClone(item):undefined;
  }
  /** Stable ordering makes catalogue output and test snapshots reproducible. */
  list():ModuleRegistration[] {
    return [...this.entries.values()]
      .sort((a,b)=>a.manifest.name.localeCompare(b.manifest.name)||a.manifest.id.localeCompare(b.manifest.id))
      .map(item=>structuredClone(item));
  }
}
