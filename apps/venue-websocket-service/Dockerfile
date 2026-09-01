FROM node:22-alpine
WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/db/package.json packages/db/
COPY packages/auth/package.json packages/auth/
COPY packages/telemetry/package.json packages/telemetry/
COPY packages/events/package.json packages/events/
COPY packages/contracts/package.json packages/contracts/
COPY packages/institution-packs/package.json packages/institution-packs/
COPY apps/venue-websocket-service/package.json apps/venue-websocket-service/

RUN npm ci --workspace=@buffrsandbox/venue-websocket-service --include-workspace-root

COPY packages packages
COPY apps/venue-websocket-service apps/venue-websocket-service

WORKDIR /app/apps/venue-websocket-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3046
CMD ["npx", "tsx", "src/main.ts"]
