FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY packages/db ./packages/db
COPY packages/auth ./packages/auth
COPY packages/telemetry ./packages/telemetry
COPY apps/sadc-rtgs-service ./apps/sadc-rtgs-service
RUN npm install
WORKDIR /app/apps/sadc-rtgs-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3028
CMD ["npx", "tsx", "src/main.ts"]
