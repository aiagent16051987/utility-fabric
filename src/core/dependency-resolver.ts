export interface DependencyRequirement {id:string;range:string;}
export interface AvailableModule {id:string;version:string;dependencies?:DependencyRequirement[];}
export interface Resolution {order:AvailableModule[];errors:string[];}
function parse(v:string):number[]|null {const m=/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(v);return m?[Number(m[1]),Number(m[2]),Number(m[3])]:null;}
function cmp(a:number[],b:number[]):number {for(let i=0;i<3;i++){if(a[i]!==b[i])return a[i]!<b[i]!?-1:1;}return 0;}
export function satisfies(version:string,range:string):boolean {
 const v=parse(version);if(!v)return false;if(range==="*")return true;
 const m=/^(\^|~)?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(range);if(!m)return false;
 const base=[Number(m[2]),Number(m[3]),Number(m[4])],c=cmp(v,base);if(!m[1])return c===0;if(c<0)return false;
 if(m[1]==="~")return v[0]===base[0]&&v[1]===base[1];
 if(base[0]>0)return v[0]===base[0];if(base[1]>0)return v[0]===0&&v[1]===base[1];return v[0]===0&&v[1]===0&&v[2]===base[2];
}
export function resolveDependencies(rootId:string,available:AvailableModule[]):Resolution {
 const byId=new Map<string,AvailableModule[]>();for(const item of available){const list=byId.get(item.id)??[];list.push(item);byId.set(item.id,list);}
 const errors:string[]=[],order:AvailableModule[]=[],visiting=new Set<string>(),visited=new Set<string>(),selected=new Map<string,AvailableModule>();
 function visit(id:string,range="*"):void {
  if(visiting.has(id)){errors.push(`Dependency cycle detected at ${id}.`);return;}if(visited.has(id)){const prior=selected.get(id);if(prior&&!satisfies(prior.version,range))errors.push(`Conflicting dependency ranges for ${id}: selected ${prior.version} does not satisfy ${range}.`);return;}
  const candidates=(byId.get(id)??[]).filter(x=>satisfies(x.version,range)).sort((a,b)=>cmp(parse(b.version)!,parse(a.version)!));
  if(!candidates.length){errors.push(`Missing dependency ${id} satisfying ${range}.`);return;}
  if(candidates.length>1&&candidates[0]!.version===candidates[1]!.version){errors.push(`Ambiguous duplicate module ${id}@${candidates[0]!.version}.`);return;}
  const chosen=candidates[0]!;selected.set(id,chosen);visiting.add(id);for(const dep of chosen.dependencies??[])visit(dep.id,dep.range);visiting.delete(id);visited.add(id);order.push(chosen);
 }
 visit(rootId);return {order:errors.length?[]:order,errors};
}
