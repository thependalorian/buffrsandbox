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
FROM node:22-alpine
WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/db/package.json packages/db/
COPY packages/auth/package.json packages/auth/
COPY packages/telemetry/package.json packages/telemetry/
COPY packages/events/package.json packages/events/
COPY packages/contracts/package.json packages/contracts/
COPY packages/institution-packs/package.json packages/institution-packs/
COPY apps/${service_dir}/package.json apps/${service_dir}/

RUN npm ci --workspace=${workspace} --include-workspace-root

COPY packages packages
COPY apps/${service_dir} apps/${service_dir}

WORKDIR /app/apps/${service_dir}
RUN npx tsc -p tsconfig.json || true
EXPOSE ${port}
CMD ["npx", "tsx", "src/main.ts"]
EOF
}

# service_dir:workspace:port
SERVICES=(
  "identity-service:@buffrsandbox/identity-service:3001"
  "host-bank-service:@buffrsandbox/host-bank-service:3002"
  "regulator-workflow-service:@buffrsandbox/regulator-workflow-service:3003"
  "open-banking-service:@buffrsandbox/open-banking-service:3004"
  "bank-simulator-service:@buffrsandbox/bank-simulator-service:3005"
  "sandbox-lifecycle-service:@buffrsandbox/sandbox-lifecycle-service:3006"
  "observation-deck-service:@buffrsandbox/observation-deck-service:3007"
  "synthetic-data-service:@buffrsandbox/synthetic-data-service:3008"
  "marketplace-service:@buffrsandbox/marketplace-service:3009"
  "workspace-service:@buffrsandbox/workspace-service:3010"
  "hackathon-event-service:@buffrsandbox/hackathon-event-service:3011"
  "audit-service:@buffrsandbox/audit-service:3012"
  "notification-service:@buffrsandbox/notification-service:3013"
  "namibia-qr-service:@buffrsandbox/namibia-qr-service:3014"
  "distributed-ledger-sandbox-service:@buffrsandbox/distributed-ledger-sandbox-service:3016"
  "ml-sandbox-service:@buffrsandbox/ml-sandbox-service:3017"
  "hackathon-team-service:@buffrsandbox/hackathon-team-service:3018"
  "hackathon-submission-service:@buffrsandbox/hackathon-submission-service:3019"
  "hackathon-judging-service:@buffrsandbox/hackathon-judging-service:3020"
  "buffr-reglens-service:@buffrsandbox/buffr-reglens-service:3021"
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
  "esignature-service:@buffrsandbox/esignature-service:3043"
  "atm-service:@buffrsandbox/atm-service:3044"
  "infrastructure-service:@buffrsandbox/infrastructure-service:3045"
  "venue-websocket-service:@buffrsandbox/venue-websocket-service:3046"
  "gateway:@buffrsandbox/gateway:3000"
)

for entry in "${SERVICES[@]}"; do
  IFS=: read -r dir ws port <<<"$entry"
  write_dockerfile "$dir" "$ws" "$port"
  echo "wrote apps/$dir/Dockerfile"
done

echo "sync-service-dockerfiles: done (${#SERVICES[@]} files)"
