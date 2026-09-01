FROM node:22-alpine
WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/db/package.json packages/db/
COPY packages/auth/package.json packages/auth/
COPY packages/telemetry/package.json packages/telemetry/
COPY packages/events/package.json packages/events/
COPY packages/contracts/package.json packages/contracts/
COPY packages/institution-packs/package.json packages/institution-packs/
COPY apps/hackathon-team-service/package.json apps/hackathon-team-service/

RUN npm ci --workspace=@buffrsandbox/hackathon-team-service --include-workspace-root

COPY packages packages
COPY apps/hackathon-team-service apps/hackathon-team-service

WORKDIR /app/apps/hackathon-team-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3018
CMD ["npx", "tsx", "src/main.ts"]
