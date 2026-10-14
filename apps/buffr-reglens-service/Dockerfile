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
COPY apps/buffr-reglens-service/package.json apps/buffr-reglens-service/

RUN npm ci --workspace=@buffrsandbox/buffr-reglens-service --include-workspace-root

COPY packages packages
COPY apps/buffr-reglens-service apps/buffr-reglens-service

WORKDIR /app/apps/buffr-reglens-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3021
CMD ["npx", "tsx", "src/main.ts"]
