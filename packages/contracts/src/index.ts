/** The canonical public hostnames of the platform (marketing, console, API, account information, data, docs). */
export const HOSTS = {
  marketing: "https://sandbox.buffr.ai",
  app: "https://app.sandbox.buffr.ai",
  api: "https://api.sandbox.buffr.ai",
  ais: "https://ais.sandbox.buffr.ai",
  data: "https://data.sandbox.buffr.ai",
  docs: "https://docs.sandbox.buffr.ai",
} as const;

/** Use BUFFR_AIS_URL — never buffr-connect's BUFFR_SANDBOX_URL. */
export const AIS_ENV_VAR = "BUFFR_AIS_URL";

/** Work order (DEC-35 / W19) section 10.1 — public provisioning request shape. */
export type SandboxWorkloadType = "workspace" | "notebook";

export interface ProvisionSandboxWorkloadRequest {
  sandboxId: string;
  workloadType: SandboxWorkloadType;
  profileId: string;
  idempotencyKey: string;
}

/** Work order (DEC-35 / W19) section 10.2 — internal command (constructed server-side only). */
export interface ProvisionSandboxWorkloadCommand {
  requestId: string;
  idempotencyKey: string;
  tenantId: string;
  orgId: string;
  sandboxId: string;
  participantId: string;
  workloadType: SandboxWorkloadType;
  profileId: string;
  namespace: string;
  runtimeClassName: string;
  policyVersion: string;
}

/** Work order (DEC-35 / W19) section 10.3 — persisted lifecycle states. */
export type SandboxWorkloadState =
  | "REQUESTED"
  | "VALIDATING"
  | "QUEUED"
  | "PROVISIONING"
  | "STARTING"
  | "RUNNING"
  | "STOPPING"
  | "TERMINATED"
  | "FAILED"
  | "EXPIRED";

/** Adapter between the work-order granular states and the coarse workspace status. */
export const WORKLOAD_STATE_TO_WORKSPACE_STATUS: Record<SandboxWorkloadState, string> = {
  REQUESTED: "PROVISIONING",
  VALIDATING: "PROVISIONING",
  QUEUED: "PROVISIONING",
  PROVISIONING: "PROVISIONING",
  STARTING: "PROVISIONING",
  RUNNING: "READY",
  STOPPING: "SUSPENDED",
  TERMINATED: "DESTROYED",
  FAILED: "ABANDONED",
  EXPIRED: "ABANDONED",
};
