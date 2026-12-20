import type { ProvisionSandboxWorkloadRequest } from "@buffrsandbox/contracts";

export interface ProvisionWorkspaceBody {
  dataset_bundle: string;
  idempotency_key: string;
  workload_type: string;
  profile_id?: string;
  sandbox_id?: string;
  application_id?: string;
  listing_id?: string;
  id_verification_id?: string;
}

export function toProvisionBody(
  req: ProvisionSandboxWorkloadRequest,
  opts: { datasetBundle?: string; applicationId?: string | null } = {},
): ProvisionWorkspaceBody {
  return {
    dataset_bundle: opts.datasetBundle ?? "customers-10k",
    idempotency_key: req.idempotencyKey,
    workload_type: req.workloadType,
    profile_id: req.profileId,
    sandbox_id: req.sandboxId,
    ...(opts.applicationId ? { application_id: opts.applicationId } : {}),
  };
}