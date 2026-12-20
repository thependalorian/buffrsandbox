#!/usr/bin/env bash
# Regenerate Nest service Dockerfiles — root lockfile + npm ci (Security_Setup.pdf).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"

write_dockerfile() {
  local service_dir="$1"
  local workspace="$2"
  local port="$3"
  local dockerfile="$ROOT/apps/$service_dir/Dockerfile"

  cat >"$dockerfile" <<EOF
FROM node:24.9.0-alpine
WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/db/package.json packages/db/
COPY packages/auth/package.json packages/auth/
COPY packages/telemetry/package.json packages/telemetry/
COPY packages/audit/package.json packages/audit/
COPY packages/events/package.json packages/events/
COPY packages/contracts/package.json packages/contracts/
COPY packages/institution-packs/package.json packages/institution-packs/
COPY packages/open-banking-core/package.json packages/open-banking-core/
COPY packages/money/package.json packages/money/
COPY packages/service-kit/package.json packages/service-kit/
COPY apps/${service_dir}/package.json apps/${service_dir}/

RUN npm ci --workspace=${workspace} --include-workspace-root

COPY packages packages
COPY apps/${service_dir} apps/${service_dir}

WORKDIR /app/apps/${service_dir}
EXPOSE ${port}
CMD ["npx", "tsx", "src/main.ts"]
EOF
}

# service_dir:workspace:port
SERVICES=(
  "identity-service:@buffrsandbox/identity-service:3001"
  "institution-service:@buffrsandbox/institution-service:3002"
  "regulator-workflow-service:@buffrsandbox/regulator-workflow-service:3003"
  "oidc-service:@buffrsandbox/oidc-service:3004"
  "bank-simulator-service:@buffrsandbox/bank-simulator-service:3005"
  "sandbox-lifecycle-service:@buffrsandbox/sandbox-lifecycle-service:3006"
  "observation-deck-service:@buffrsandbox/observation-deck-service:3007"
  "synthetic-data-service:@buffrsandbox/synthetic-data-service:3008"
  "marketplace-service:@buffrsandbox/marketplace-service:3009"
  "workspace-service:@buffrsandbox/workspace-service:3010"
  "audit-service:@buffrsandbox/audit-service:3012"
  "notification-service:@buffrsandbox/notification-service:3013"
  "qr-service:@buffrsandbox/qr-service:3014"
  "distributed-ledger-sandbox-service:@buffrsandbox/distributed-ledger-sandbox-service:3016"
  "ml-sandbox-service:@buffrsandbox/ml-sandbox-service:3017"
  "reglens-service:@buffrsandbox/reglens-service:3021"
  "ais-service:@buffrsandbox/ais-service:3022"
  "pis-service:@buffrsandbox/pis-service:3023"
  "cof-service:@buffrsandbox/cof-service:3024"
  "cop-service:@buffrsandbox/cop-service:3025"
  "namclear-service:@buffrsandbox/namclear-service:3026"
  "niss-service:@buffrsandbox/niss-service:3027"
  "sadc-rtgs-service:@buffrsandbox/sadc-rtgs-service:3028"
  "ips-service:@buffrsandbox/ips-service:3029"
  "ledger-service:@buffrsandbox/ledger-service:3030"
  "risk-service:@buffrsandbox/risk-service:3031"
  "dispute-service:@buffrsandbox/dispute-service:3032"
  "policy-service:@buffrsandbox/policy-service:3033"
  "card-service:@buffrsandbox/card-service:3034"
  "emoney-service:@buffrsandbox/emoney-service:3035"
  "channel-service:@buffrsandbox/channel-service:3036"
  "nps-roadmap-service:@buffrsandbox/nps-roadmap-service:3037"
  "economics-service:@buffrsandbox/economics-service:3038"
  "tokenisation-sandbox-service:@buffrsandbox/tokenisation-sandbox-service:3039"
  "regulatory-status-service:@buffrsandbox/regulatory-status-service:3040"
  "pki-service:@buffrsandbox/pki-service:3041"
  "certificate-service:@buffrsandbox/certificate-service:3042"
  "key-management-service:@buffrsandbox/key-management-service:3050"
  "egress-proxy-service:@buffrsandbox/egress-proxy-service:3051"
  "workspace-ingress-service:@buffrsandbox/workspace-ingress-service:3062"
  "nprs-simulator-service:@buffrsandbox/nprs-simulator-service:3052"
  "nsa-simulator-service:@buffrsandbox/nsa-simulator-service:3053"
  "proof-of-life-service:@buffrsandbox/proof-of-life-service:3054"
  "esignature-service:@buffrsandbox/esignature-service:3043"
  "atm-service:@buffrsandbox/atm-service:3044"
  "infrastructure-service:@buffrsandbox/infrastructure-service:3045"
  "financial-intelligence-service:@buffrsandbox/financial-intelligence-service:3049"
  "tax-administration-service:@buffrsandbox/tax-administration-service:3055"
  "bipa-simulator-service:@buffrsandbox/bipa-simulator-service:3060"
  "health-data-service:@buffrsandbox/health-data-service:3062"
  "health-provider-service:@buffrsandbox/health-provider-service:3066"
  "governance-service:@buffrsandbox/governance-service:3061"
  "virtual-asset-compliance-service:@buffrsandbox/virtual-asset-compliance-service:3063"
  "digital-id-service:@buffrsandbox/digital-id-service:3047"
  "consent-service:@buffrsandbox/consent-service:3048"
  "customs-service:@buffrsandbox/customs-service:3056"
  "e-invoicing-service:@buffrsandbox/e-invoicing-service:3057"
  "framework-register-service:@buffrsandbox/framework-register-service:3058"
  "reconciliation-service:@buffrsandbox/reconciliation-service:3059"
  "api-gateway:@buffrsandbox/api-gateway:3000"
)

for entry in "${SERVICES[@]}"; do
  IFS=: read -r dir ws port <<<"$entry"
  write_dockerfile "$dir" "$ws" "$port"
  echo "wrote apps/$dir/Dockerfile"
done

echo "sync-service-dockerfiles: done (${#SERVICES[@]} files)"
