FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY packages/db ./packages/db
COPY packages/telemetry ./packages/telemetry
COPY packages/auth ./packages/auth
COPY apps/card-service ./apps/card-service
RUN npm install
WORKDIR /app/apps/card-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3034
CMD ["npx", "tsx", "src/main.ts"]
