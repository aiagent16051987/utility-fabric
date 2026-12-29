import type {ModuleRegistration} from "../core/types";
import {ModuleLifecycleManager,type LifecycleStorage} from "../core/module-lifecycle";
function safeBrowserStorage():LifecycleStorage {
 const fallback=new Map<string,string>();
 try { const storage=window.localStorage; storage.getItem("utility-fabric.storage-probe"); return storage; }
 catch { return {getItem:key=>fallback.get(key)??null,setItem:(key,value)=>{fallback.set(key,value);},removeItem:key=>{fallback.delete(key);}}; }
}
export function createModuleWorkspacePanel(entries:readonly ModuleRegistration[]):HTMLElement {
 const panel=document.createElement("section");panel.className="panel registry module-workspace";
 const eyebrow=document.createElement("p");eyebrow.className="eyebrow";eyebrow.textContent="MODULE WORKSPACE";
 const title=document.createElement("h3");title.textContent="Manage your utility modules";
 const note=document.createElement("p");note.className="fine";note.textContent="Workspace preferences are stored locally. These controls do not download or execute third-party code, grant host permissions, or certify module safety.";
 const rows=document.createElement("div");const lifecycle=new ModuleLifecycleManager(new Set(entries.map(x=>x.manifest.id)),safeBrowserStorage());
 function renderRows():void {
  rows.replaceChildren();
  for(const entry of entries){
   const state=lifecycle.get(entry.manifest.id);const row=document.createElement("article");row.className="workspace-module";
   const details=document.createElement("div");const name=document.createElement("strong");name.textContent=entry.manifest.name;
   const meta=document.createElement("small");meta.textContent=entry.manifest.id+" · v"+entry.manifest.version;
   const description=document.createElement("p");description.textContent=entry.manifest.description;
   const status=document.createElement("span");status.className="tag";status.textContent=!state.installed?"Not in workspace":state.enabled?"Enabled":"Disabled";
   details.append(name,meta,description,status);
   const controls=document.createElement("div");controls.className="workspace-actions";const primary=document.createElement("button");primary.className="secondary";
   primary.textContent=!state.installed?"Add to workspace":state.enabled?"Disable":"Enable";
   primary.addEventListener("click",()=>{if(!state.installed)lifecycle.install(entry.manifest.id);else if(state.enabled)lifecycle.disable(entry.manifest.id);else lifecycle.enable(entry.manifest.id);renderRows();});
   controls.append(primary);
   if(state.installed){const remove=document.createElement("button");remove.className="secondary";remove.textContent="Remove";remove.addEventListener("click",()=>{lifecycle.uninstall(entry.manifest.id);renderRows();});controls.append(remove);}
   row.append(details,controls);rows.append(row);
  }
 }
 panel.append(eyebrow,title,note,rows);renderRows();return panel;
}
