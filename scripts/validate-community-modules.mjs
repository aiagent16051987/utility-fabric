import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
const ROOT=process.argv[2]??"community-modules";
const ID=/^[a-z0-9]+(?:[.-][a-z0-9]+)+$/;
const VERSION=/^(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)$/;
const TARGETS=new Set(["standard-web","pi-browser","solohost"]);
const PERMISSIONS=new Set(["local-storage","clipboard-read","clipboard-write"]);
const KEYS=["id","name","version","apiVersion","description","targets","permissions","networkAccess","entry"].sort();
function fail(s){throw new Error(s)}
function validateManifest(m,folder){
 if(!m||typeof m!=="object"||Array.isArray(m))fail("manifest must be a JSON object");
 const keys=Object.keys(m).sort();if(keys.length!==KEYS.length||keys.some((k,i)=>k!==KEYS[i]))fail("manifest fields do not match strict v1 contract");
 if(typeof m.id!=="string"||!ID.test(m.id)||m.id.length>128)fail("invalid module id");
 if(m.id!==folder)fail("directory name must exactly match manifest id");
 if(typeof m.name!=="string"||m.name.trim().length<2||m.name.length>80)fail("invalid module name");
 if(typeof m.version!=="string"||!VERSION.test(m.version))fail("version must be strict MAJOR.MINOR.PATCH");
 if(m.apiVersion!==1)fail("unsupported apiVersion");
 if(typeof m.description!=="string"||m.description.trim().length<10||m.description.length>500)fail("invalid description");
 if(!Array.isArray(m.targets)||!m.targets.length||new Set(m.targets).size!==m.targets.length||m.targets.some(x=>!TARGETS.has(x)))fail("targets must be unique supported targets");
 if(!Array.isArray(m.permissions)||new Set(m.permissions).size!==m.permissions.length||m.permissions.some(x=>!PERMISSIONS.has(x)))fail("permissions must be unique supported permissions");
 if(m.networkAccess!==false)fail("networkAccess must remain false under API v1");
 if(typeof m.entry!=="string"||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(m.entry))fail("invalid entry identifier");
}
export async function validateCommunityModules(root){
 let entries;try{entries=await readdir(root,{withFileTypes:true})}catch(e){if(e.code==="ENOENT")return{count:0,modules:[]};throw e}
 const dirs=entries.filter(e=>e.isDirectory()).sort((a,b)=>a.name.localeCompare(b.name)),ids=new Set(),modules=[];
 for(const dir of dirs){
  const base=path.join(root,dir.name);let m;
  try{m=JSON.parse(await readFile(path.join(base,"manifest.json"),"utf8"))}catch(e){fail(`${dir.name}: cannot read manifest.json (${e.message})`)}
  validateManifest(m,dir.name);if(ids.has(m.id))fail(`duplicate module id: ${m.id}`);ids.add(m.id);
  for(const rel of ["README.md","evidence/validation.md",`src/${m.entry}.js`]){
   try{if(!(await stat(path.join(base,rel))).isFile())fail(`${dir.name}: required path is not a file: ${rel}`)}
   catch(e){if(e.message.includes("required path"))throw e;fail(`${dir.name}: missing required file: ${rel}`)}
  }
  if((await readFile(path.join(base,"evidence/validation.md"),"utf8")).trim().length<80)fail(`${dir.name}: validation evidence is too short to be reviewable`);
  modules.push({id:m.id,version:m.version});
 }
 return{count:modules.length,modules};
}
if(process.argv[1]&&import.meta.url===new URL(process.argv[1],"file:").href){
 try{console.log(JSON.stringify({status:"valid",...(await validateCommunityModules(ROOT))},null,2))}
 catch(e){console.error(`Community module admission failed: ${e.message}`);process.exitCode=1}
}
