import type {ModuleManifest,Permission} from "./types";
const allowedPermissions:ReadonlySet<string>=new Set(["local-storage","clipboard-read","clipboard-write"]);
const allowedTargets=new Set(["standard-web","pi-browser","solohost"]);
export function validateManifest(value:unknown):value is ModuleManifest {
 if(!value||typeof value!=="object")return false; const m=value as Record<string,unknown>;
 if(typeof m.id!=="string"||!/^[a-z0-9]+([.-][a-z0-9]+)+$/.test(m.id))return false;
 if(typeof m.name!=="string"||m.name.trim().length<2)return false;
 if(typeof m.version!=="string"||!/^\d+\.\d+\.\d+$/.test(m.version))return false;
 if(m.apiVersion!==1||typeof m.description!=="string"||typeof m.entry!=="string"||m.networkAccess!==false)return false;
 if(!Array.isArray(m.targets)||m.targets.length===0||!m.targets.every(x=>typeof x==="string"&&allowedTargets.has(x)))return false;
 if(!Array.isArray(m.permissions)||!m.permissions.every(x=>typeof x==="string"&&allowedPermissions.has(x)))return false;
 return true;
}
export function assertManifest(value:unknown):asserts value is ModuleManifest {if(!validateManifest(value))throw new Error("Invalid module manifest: unsupported fields, target, permission, or API version.");}