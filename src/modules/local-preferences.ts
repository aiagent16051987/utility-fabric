import type {FabricModule,ModuleManifest,ModuleContext} from "../core/types";

export interface LocalPreferenceInput {
  operation: "get" | "set" | "remove";
  key: string;
  value?: string;
}
export interface LocalPreferenceResult { value?: string; removed?: boolean; }

export const localPreferencesManifest: ModuleManifest = {
  id: "utility-fabric.local-preferences",
  name: "Local Preferences",
  version: "1.0.0",
  apiVersion: 1,
  description: "Stores and retrieves user preferences through an explicitly granted host storage capability.",
  targets: ["standard-web", "pi-browser", "solohost"],
  permissions: ["local-storage"],
  networkAccess: false,
  entry: "local-preferences"
};

export const localPreferences: FabricModule<LocalPreferenceInput, LocalPreferenceResult> = {
  manifest: localPreferencesManifest,
  execute(input, context: ModuleContext) {
    if (!input || typeof input !== "object" || !["get", "set", "remove"].includes(input.operation)) {
      throw new TypeError("Unsupported preference operation.");
    }
    if (typeof input.key !== "string" || !/^[a-z0-9._-]{1,80}$/i.test(input.key)) {
      throw new TypeError("Preference key must be 1-80 safe characters.");
    }
    if (!context.grantedPermissions.has("local-storage") || !context.storage) {
      throw new Error("Local storage capability is unavailable.");
    }
    if (input.operation === "get") return { value: context.storage.get(input.key) ?? undefined };
    if (input.operation === "remove") {
      context.storage.remove(input.key);
      return { removed: true };
    }
    if (typeof input.value !== "string" || input.value.length > 10_000) {
      throw new TypeError("Preference value must be text up to 10,000 characters.");
    }
    context.storage.set(input.key, input.value);
    return { value: input.value };
  }
};
