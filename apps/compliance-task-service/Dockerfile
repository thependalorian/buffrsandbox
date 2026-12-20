FROM node:24.9.0-alpine
WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/db/package.json packages/db/
COPY packages/auth/package.json packages/auth/
COPY packages/telemetry/package.json packages/telemetry/
COPY packages/audit/package.json packages/audit/
COPY packages/service-kit/package.json packages/service-kit/
COPY apps/compliance-task-service/package.json apps/compliance-task-service/

RUN npm ci --workspace=@buffrsandbox/compliance-task-service --include-workspace-root

COPY packages packages
COPY apps/compliance-task-service apps/compliance-task-service

WORKDIR /app/apps/compliance-task-service
EXPOSE 3065
CMD ["npx", "tsx", "src/main.ts"]
