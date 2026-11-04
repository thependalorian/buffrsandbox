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
COPY apps/proof-of-life-service/package.json apps/proof-of-life-service/

RUN npm ci --workspace=@buffrsandbox/proof-of-life-service --include-workspace-root

COPY packages packages
COPY apps/proof-of-life-service apps/proof-of-life-service

WORKDIR /app/apps/proof-of-life-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3054
CMD ["npx", "tsx", "src/main.ts"]
