export interface LifecycleState { moduleId: string; installed: boolean; enabled: boolean; updatedAt: number; }
export interface LifecycleStorage { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void; }
const STORAGE_VERSION = 1;
const DEFAULT_KEY = "utility-fabric.module-lifecycle.v1";
/** Workspace preferences only; never an authorization decision or security boundary. */
export class ModuleLifecycleManager {
  private readonly states = new Map<string, LifecycleState>();
  constructor(private readonly knownModuleIds: ReadonlySet<string>, private readonly storage: LifecycleStorage, private readonly key = DEFAULT_KEY, defaultInstalledIds: readonly string[] = [...knownModuleIds]) {
    for (const id of defaultInstalledIds) if (knownModuleIds.has(id)) this.states.set(id, this.createState(id, true, true));
    this.restore();
  }
  install(moduleId: string): LifecycleState { this.assertKnown(moduleId); const next=this.createState(moduleId,true,true); this.states.set(moduleId,next); this.persist(); return {...next}; }
  uninstall(moduleId: string): LifecycleState { this.assertKnown(moduleId); const next=this.createState(moduleId,false,false); this.states.set(moduleId,next); this.persist(); return {...next}; }
  enable(moduleId: string): LifecycleState { this.assertKnown(moduleId); if (!this.states.get(moduleId)?.installed) throw new Error("A module must be in the workspace before it can be enabled."); const next=this.createState(moduleId,true,true); this.states.set(moduleId,next); this.persist(); return {...next}; }
  disable(moduleId: string): LifecycleState { this.assertKnown(moduleId); if (!this.states.get(moduleId)?.installed) throw new Error("A module must be in the workspace before it can be disabled."); const next=this.createState(moduleId,true,false); this.states.set(moduleId,next); this.persist(); return {...next}; }
  get(moduleId: string): LifecycleState { this.assertKnown(moduleId); return {...(this.states.get(moduleId) ?? this.createState(moduleId,false,false))}; }
  list(): LifecycleState[] { return [...this.knownModuleIds].sort().map(id=>this.get(id)); }
  private createState(moduleId:string,installed:boolean,enabled:boolean):LifecycleState { return {moduleId,installed,enabled:installed&&enabled,updatedAt:Date.now()}; }
  private assertKnown(moduleId:string):void { if(!this.knownModuleIds.has(moduleId)) throw new Error("Unknown module: "+moduleId); }
  private restore():void {
    let raw:string|null; try { raw=this.storage.getItem(this.key); } catch { return; } if(!raw)return;
    try {
      const parsed:unknown=JSON.parse(raw); if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))return;
      const envelope=parsed as Record<string,unknown>; if(envelope.version!==STORAGE_VERSION||!Array.isArray(envelope.modules))return;
      for(const candidate of envelope.modules){
        if(!candidate||typeof candidate!=="object"||Array.isArray(candidate))continue;
        const item=candidate as Record<string,unknown>;
        if(typeof item.moduleId!=="string"||!this.knownModuleIds.has(item.moduleId))continue;
        if(typeof item.installed!=="boolean"||typeof item.enabled!=="boolean"||!Number.isFinite(item.updatedAt))continue;
        if(item.installed===false&&item.enabled===true)continue;
        this.states.set(item.moduleId,{moduleId:item.moduleId,installed:item.installed,enabled:item.installed&&item.enabled,updatedAt:item.updatedAt as number});
      }
    } catch { /* Invalid preference data is ignored. */ }
  }
  private persist():void { try { this.storage.setItem(this.key,JSON.stringify({version:STORAGE_VERSION,modules:this.list()})); } catch { /* Best-effort persistence. */ } }
}
