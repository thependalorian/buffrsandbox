FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY packages/db ./packages/db
COPY packages/auth ./packages/auth
COPY packages/telemetry ./packages/telemetry
COPY apps/open-banking-service ./apps/open-banking-service
RUN npm install
WORKDIR /app/apps/open-banking-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3004
CMD ["npx", "tsx", "src/main.ts"]
