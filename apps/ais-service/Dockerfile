FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY packages/db ./packages/db
COPY packages/auth ./packages/auth
COPY packages/telemetry ./packages/telemetry
COPY apps/ais-service ./apps/ais-service
RUN npm install
WORKDIR /app/apps/ais-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3022
CMD ["npx", "tsx", "src/main.ts"]
