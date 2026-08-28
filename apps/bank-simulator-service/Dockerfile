FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY packages/db ./packages/db
COPY packages/auth ./packages/auth
COPY packages/telemetry ./packages/telemetry
COPY apps/bank-simulator-service ./apps/bank-simulator-service
RUN npm install
WORKDIR /app/apps/bank-simulator-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3005
CMD ["npx", "tsx", "src/main.ts"]
