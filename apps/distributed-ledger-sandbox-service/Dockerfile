FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY packages/db ./packages/db
COPY packages/auth ./packages/auth
COPY packages/telemetry ./packages/telemetry
COPY apps/distributed-ledger-sandbox-service ./apps/distributed-ledger-sandbox-service
RUN npm install
WORKDIR /app/apps/distributed-ledger-sandbox-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3016
CMD ["npx", "tsx", "src/main.ts"]
