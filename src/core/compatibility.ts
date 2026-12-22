import type {ModuleManifest, Permission} from "./types";

export interface HostProfile {
  id: "standard-web" | "pi-browser" | "solohost";
  apiVersion: number;
  allowedPermissions: ReadonlySet<Permission>;
  networkAccess: boolean;
}
export interface CompatibilityReport {
  compatible: boolean;
  targetSupported: boolean;
  apiSupported: boolean;
  missingPermissions: Permission[];
  networkAllowed: boolean;
  reasons: string[];
}
export function checkCompatibility(manifest: ModuleManifest, host: HostProfile): CompatibilityReport {
  const targetSupported = manifest.targets.includes(host.id);
  const apiSupported = manifest.apiVersion <= host.apiVersion;
  const missingPermissions = manifest.permissions.filter(permission => !host.allowedPermissions.has(permission));
  const networkAllowed = !manifest.networkAccess || host.networkAccess;
  const reasons: string[] = [];
  if (!targetSupported) reasons.push(`Host target "${host.id}" is not declared by this module.`);
  if (!apiSupported) reasons.push(`Module API v${manifest.apiVersion} exceeds host API v${host.apiVersion}.`);
  if (missingPermissions.length) reasons.push(`Host has not granted: ${missingPermissions.join(", ")}.`);
  if (!networkAllowed) reasons.push("Module network access is not allowed by this host.");
  return {compatible: targetSupported && apiSupported && missingPermissions.length === 0 && networkAllowed, targetSupported, apiSupported, missingPermissions, networkAllowed, reasons};
}
