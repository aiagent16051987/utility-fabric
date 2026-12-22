import type {FabricModule,ModuleContext,Permission} from "../core/types";
import type {ModuleRegistry} from "../core/registry";
export interface HostGrants {permissions:ReadonlySet<Permission>;storage?:ModuleContext["storage"];}
/**
 * Executes only module objects explicitly imported and supplied by the host app.
 * Registry metadata is never treated as executable code and no remote source is fetched.
 */
function sameManifest(a:FabricModule["manifest"],b:FabricModule["manifest"]):boolean {
 const normalize=(m:FabricModule["manifest"])=>JSON.stringify({id:m.id,name:m.name,version:m.version,apiVersion:m.apiVersion,description:m.description,targets:[...m.targets].sort(),permissions:[...m.permissions].sort(),networkAccess:m.networkAccess,entry:m.entry});
 return normalize(a)===normalize(b);
}
function immutablePermissions(values:ReadonlySet<Permission>):ReadonlySet<Permission> {
 const snapshot=new Set(values);
 return Object.freeze({
  get size(){return snapshot.size;},
  has:(value:Permission)=>snapshot.has(value),
  entries:()=>snapshot.entries(),
  keys:()=>snapshot.keys(),
  values:()=>snapshot.values(),
  forEach:(callback:(value:Permission,value2:Permission,set:ReadonlySet<Permission>)=>void,thisArg?:unknown)=>snapshot.forEach(value=>callback.call(thisArg,value,value,view)),
  [Symbol.iterator]:()=>snapshot[Symbol.iterator]()
 }) as ReadonlySet<Permission>;
}
let view:ReadonlySet<Permission>;
export class HostRuntime {
 private readonly bundled=new Map<string,FabricModule<unknown,unknown>>();
 constructor(private readonly registry:ModuleRegistry,private readonly grants:HostGrants){}
 registerBundled<TInput,TOutput>(module:FabricModule<TInput,TOutput>):void{
  const registered=this.registry.get(module.manifest.id);
  if(!registered)throw new Error("Module metadata must be registered before host integration.");
  if(!sameManifest(registered.manifest,module.manifest))throw new Error("Bundled module manifest does not exactly match registered metadata.");
  if(this.bundled.has(module.manifest.id))throw new Error("Module is already registered with this host.");
  this.bundled.set(module.manifest.id,module as FabricModule<unknown,unknown>);
 }
 async execute<TInput,TOutput>(id:string,input:TInput):Promise<TOutput>{
  const module=this.bundled.get(id);if(!module)throw new Error("Module is not explicitly bundled by this host.");
  const missing=module.manifest.permissions.filter(p=>!this.grants.permissions.has(p));
  if(missing.length)throw new Error(`Host permission denied: ${missing.join(", ")}`);
  view=immutablePermissions(this.grants.permissions);\n  const context:ModuleContext={grantedPermissions:view,storage:this.grants.storage};
  return await module.execute(input,context) as TOutput;
 }
}
