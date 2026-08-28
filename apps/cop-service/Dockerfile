FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY packages/db ./packages/db
COPY packages/auth ./packages/auth
COPY packages/telemetry ./packages/telemetry
COPY apps/cop-service ./apps/cop-service
RUN npm install
WORKDIR /app/apps/cop-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3025
CMD ["npx", "tsx", "src/main.ts"]
