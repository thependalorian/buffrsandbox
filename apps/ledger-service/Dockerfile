FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY packages/db ./packages/db
COPY packages/telemetry ./packages/telemetry
COPY packages/auth ./packages/auth
COPY apps/ledger-service ./apps/ledger-service
RUN npm install
WORKDIR /app/apps/ledger-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3030
CMD ["npx", "tsx", "src/main.ts"]
