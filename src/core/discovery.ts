import type {ModuleRegistration} from "./types";

export interface DiscoveryFilters {
  query?: string;
  target?: "standard-web" | "pi-browser" | "solohost";
  status?: ModuleRegistration["status"];
}
export function discoverModules(entries: readonly ModuleRegistration[], filters: DiscoveryFilters = {}): ModuleRegistration[] {
  const query = filters.query?.trim().toLocaleLowerCase() ?? "";
  return entries
    .filter(({manifest, status}) => !filters.target || manifest.targets.includes(filters.target))
    .filter(({status}) => !filters.status || status === filters.status)
    .filter(({manifest}) => !query || [manifest.id, manifest.name, manifest.description].some(value => value.toLocaleLowerCase().includes(query)))
    .map(entry => structuredClone(entry))
    .sort((a, b) => a.manifest.name.localeCompare(b.manifest.name));
}
