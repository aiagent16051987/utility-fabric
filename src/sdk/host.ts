import type {FabricModule,ModuleContext,Permission} from "../core/types";
import type {ModuleRegistry} from "../core/registry";
export interface HostGrants {permissions:ReadonlySet<Permission>;storage?:ModuleContext["storage"];}
/**
 * Executes only module objects explicitly imported and supplied by the host app.
 * Registry metadata is never treated as executable code and no remote source is fetched.
 */
export class HostRuntime {
 private readonly bundled=new Map<string,FabricModule<unknown,unknown>>();
 constructor(private readonly registry:ModuleRegistry,private readonly grants:HostGrants){}
 registerBundled<TInput,TOutput>(module:FabricModule<TInput,TOutput>):void{
  const registered=this.registry.get(module.manifest.id);
  if(!registered)throw new Error("Module metadata must be registered before host integration.");
  if(registered.manifest.version!==module.manifest.version||registered.manifest.apiVersion!==module.manifest.apiVersion)throw new Error("Bundled module does not match registered metadata.");
  if(this.bundled.has(module.manifest.id))throw new Error("Module is already registered with this host.");
  this.bundled.set(module.manifest.id,module as FabricModule<unknown,unknown>);
 }
 async execute<TInput,TOutput>(id:string,input:TInput):Promise<TOutput>{
  const module=this.bundled.get(id);if(!module)throw new Error("Module is not explicitly bundled by this host.");
  const missing=module.manifest.permissions.filter(p=>!this.grants.permissions.has(p));
  if(missing.length)throw new Error(`Host permission denied: ${missing.join(", ")}`);
  const context:ModuleContext={grantedPermissions:this.grants.permissions,storage:this.grants.storage};
  return await module.execute(input,context) as TOutput;
 }
}
