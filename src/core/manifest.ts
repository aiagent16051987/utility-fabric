import type {ModuleManifest} from "./types";
const allowedPermissions:ReadonlySet<string>=new Set(["local-storage","clipboard-read","clipboard-write"]);
const allowedTargets=new Set(["standard-web","pi-browser","solohost"]);
const manifestKeys=new Set(["id","name","version","apiVersion","description","targets","permissions","networkAccess","entry"]);
export function validateManifest(value:unknown):value is ModuleManifest {
 if(!value||typeof value!=="object"||Array.isArray(value))return false;
 const m=value as Record<string,unknown>;
 const keys=Object.keys(m);
 if(keys.length!==manifestKeys.size||keys.some(key=>!manifestKeys.has(key)))return false;
 if(typeof m.id!=="string"||m.id.length>128||!/^[a-z0-9]+([.-][a-z0-9]+)+$/.test(m.id))return false;
 if(typeof m.name!=="string"||m.name.trim().length<2||m.name.length>80)return false;
 if(typeof m.version!=="string"||!/^(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)$/.test(m.version))return false;
 if(m.apiVersion!==1||typeof m.description!=="string"||m.description.trim().length<10||m.description.length>500)return false;
 if(typeof m.entry!=="string"||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(m.entry))return false;
 if(m.networkAccess!==false)return false;
 if(!Array.isArray(m.targets)||m.targets.length===0||!m.targets.every(x=>typeof x==="string"&&allowedTargets.has(x))||new Set(m.targets).size!==m.targets.length)return false;
 if(!Array.isArray(m.permissions)||!m.permissions.every(x=>typeof x==="string"&&allowedPermissions.has(x))||new Set(m.permissions).size!==m.permissions.length)return false;
 return true;
}
export function assertManifest(value:unknown):asserts value is ModuleManifest {if(!validateManifest(value))throw new Error("Invalid module manifest: invalid shape, identifier, version, entry, target, permission, or API version.");}
