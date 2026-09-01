FROM node:22-alpine
WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/db/package.json packages/db/
COPY packages/auth/package.json packages/auth/
COPY packages/telemetry/package.json packages/telemetry/
COPY packages/events/package.json packages/events/
COPY packages/contracts/package.json packages/contracts/
COPY packages/institution-packs/package.json packages/institution-packs/
COPY apps/host-bank-service/package.json apps/host-bank-service/

RUN npm ci --workspace=@buffrsandbox/host-bank-service --include-workspace-root

COPY packages packages
COPY apps/host-bank-service apps/host-bank-service

WORKDIR /app/apps/host-bank-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3002
CMD ["npx", "tsx", "src/main.ts"]
