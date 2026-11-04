FROM node:22-alpine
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
COPY apps/api-gateway/package.json apps/api-gateway/

RUN npm ci --workspace=@buffrsandbox/api-gateway --include-workspace-root

COPY packages packages
COPY apps/api-gateway apps/api-gateway

WORKDIR /app/apps/api-gateway
RUN npx tsc -p tsconfig.json || true
EXPOSE 3000
CMD ["npx", "tsx", "src/main.ts"]
