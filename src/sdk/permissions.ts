import type {Permission} from "../core/types";

export interface PermissionDecision {
  permission: Permission;
  granted: boolean;
  reason: "user-granted" | "user-denied" | "revoked";
  timestamp: number;
}
/** In-memory, deny-by-default permission ledger. Persistence is deliberately host-owned. */
export class PermissionManager {
  private readonly decisions = new Map<Permission, PermissionDecision>();
  constructor(private readonly supported: ReadonlySet<Permission>) {}
  request(permission: Permission, userApproved: boolean): PermissionDecision {
    if (!this.supported.has(permission)) throw new Error(`Unsupported permission: ${permission}`);
    const decision: PermissionDecision = {permission, granted: userApproved, reason: userApproved ? "user-granted" : "user-denied", timestamp: Date.now()};
    this.decisions.set(permission, decision);
    return {...decision};
  }
  revoke(permission: Permission): PermissionDecision {
    const decision: PermissionDecision = {permission, granted: false, reason: "revoked", timestamp: Date.now()};
    this.decisions.set(permission, decision);
    return {...decision};
  }
  isGranted(permission: Permission): boolean { return this.decisions.get(permission)?.granted === true; }
  snapshot(): PermissionDecision[] { return [...this.decisions.values()].map(value => ({...value})); }
  granted(): ReadonlySet<Permission> { return new Set([...this.decisions.values()].filter(value => value.granted).map(value => value.permission)); }
}
