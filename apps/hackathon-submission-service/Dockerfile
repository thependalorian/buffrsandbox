FROM node:22-alpine
WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/db/package.json packages/db/
COPY packages/auth/package.json packages/auth/
COPY packages/telemetry/package.json packages/telemetry/
COPY packages/events/package.json packages/events/
COPY packages/contracts/package.json packages/contracts/
COPY packages/institution-packs/package.json packages/institution-packs/
COPY apps/hackathon-submission-service/package.json apps/hackathon-submission-service/

RUN npm ci --workspace=@buffrsandbox/hackathon-submission-service --include-workspace-root

COPY packages packages
COPY apps/hackathon-submission-service apps/hackathon-submission-service

WORKDIR /app/apps/hackathon-submission-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3019
CMD ["npx", "tsx", "src/main.ts"]
