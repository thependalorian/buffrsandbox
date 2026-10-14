FROM node:22-alpine
WORKDIR /app

COPY package.json package-lock.json ./
COPY .npmrc ./
COPY packages/db/package.json packages/db/
COPY packages/auth/package.json packages/auth/
COPY packages/telemetry/package.json packages/telemetry/
COPY packages/events/package.json packages/events/
COPY packages/contracts/package.json packages/contracts/
COPY packages/institution-packs/package.json packages/institution-packs/
COPY apps/consent-manager-service/package.json apps/consent-manager-service/

RUN sh -c 'for i in 1 2 3 4 5 6; do npm ci --workspace=@buffrsandbox/consent-manager-service --include-workspace-root && exit 0; echo "npm ci attempt $i failed, retrying in 10s..."; sleep 10; done; echo "npm ci failed after 6 attempts"; exit 1'

COPY packages packages
COPY apps/consent-manager-service apps/consent-manager-service

WORKDIR /app/apps/consent-manager-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3048
CMD ["npx", "tsx", "src/main.ts"]
