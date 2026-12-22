import type {Permission} from "../core/types";

export interface PermissionDecision {
  permission: Permission;
  granted: boolean;
  reason: "user-granted" | "user-denied" | "revoked";
  timestamp: number;
  sequence: number;
}
/** In-memory, deny-by-default permission ledger. Persistence is deliberately host-owned. */
export class PermissionManager {
  private readonly decisions = new Map<Permission, PermissionDecision>();
  private readonly events: PermissionDecision[] = [];
  private sequence = 0;
  constructor(private readonly supported: ReadonlySet<Permission>) {}
  private assertSupported(permission: Permission): void {
    if (!this.supported.has(permission)) throw new Error(`Unsupported permission: ${permission}`);
  }
  private record(permission: Permission, granted: boolean, reason: PermissionDecision["reason"]): PermissionDecision {
    const decision: PermissionDecision = {permission, granted, reason, timestamp: Date.now(), sequence: ++this.sequence};
    this.decisions.set(permission, decision);
    this.events.push(decision);
    return {...decision};
  }
  request(permission: Permission, userApproved: boolean): PermissionDecision {
    this.assertSupported(permission);
    return this.record(permission, userApproved, userApproved ? "user-granted" : "user-denied");
  }
  revoke(permission: Permission): PermissionDecision {
    this.assertSupported(permission);
    return this.record(permission, false, "revoked");
  }
  isGranted(permission: Permission): boolean { return this.decisions.get(permission)?.granted === true; }
  /** Current state, one latest decision per permission. */
  snapshot(): PermissionDecision[] { return [...this.decisions.values()].map(value => ({...value})); }
  /** Append-only decision history for host-owned audit/export workflows. */
  auditLog(): PermissionDecision[] { return this.events.map(value => ({...value})); }
  granted(): ReadonlySet<Permission> { return new Set([...this.decisions.values()].filter(value => value.granted).map(value => value.permission)); }
}
