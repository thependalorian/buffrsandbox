FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY packages/db ./packages/db
COPY packages/telemetry ./packages/telemetry
COPY packages/auth ./packages/auth
COPY apps/nps-roadmap-service ./apps/nps-roadmap-service
RUN npm install
WORKDIR /app/apps/nps-roadmap-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3037
CMD ["npx", "tsx", "src/main.ts"]
