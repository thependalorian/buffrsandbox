FROM node:24.9.0-alpine
WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/db/package.json packages/db/
COPY packages/auth/package.json packages/auth/
COPY packages/telemetry/package.json packages/telemetry/
COPY packages/audit/package.json packages/audit/
COPY packages/money/package.json packages/money/
COPY packages/service-kit/package.json packages/service-kit/
COPY apps/regulatory-reporting-service/package.json apps/regulatory-reporting-service/

RUN npm ci --workspace=@buffrsandbox/regulatory-reporting-service --include-workspace-root

COPY packages packages
COPY apps/regulatory-reporting-service apps/regulatory-reporting-service

WORKDIR /app/apps/regulatory-reporting-service
EXPOSE 3064
CMD ["npx", "tsx", "src/main.ts"]
