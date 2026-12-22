import {ModuleRegistry} from "../../src/core/registry";
import {HostRuntime} from "../../src/sdk/host";
import {PermissionManager} from "../../src/sdk/permissions";
import {smartForms, smartFormsManifest} from "../../src/modules/smart-forms";

// Host apps explicitly bundle trusted module code. Registry metadata alone never loads code.
const policy = {supportedTargets: new Set(["standard-web"] as const), allowedPermissions: new Set(["local-storage"] as const)};
const registry = new ModuleRegistry(policy);
registry.register({manifest: smartFormsManifest, status: "automated-checks-passed"});
const permissions = new PermissionManager(policy.allowedPermissions);
// Replace this with a real user consent UI; never pre-check consent on the user's behalf.
permissions.request("local-storage", false);
const runtime = new HostRuntime(registry, {permissions: permissions.granted()});
runtime.registerBundled(smartForms);
const result = await runtime.execute(smartFormsManifest.id, {
  fields: [{name: "email", label: "Email", type: "email", required: true}],
  values: {email: "developer@example.com"}
});
console.log(result);
