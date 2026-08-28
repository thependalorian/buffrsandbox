FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY packages/db ./packages/db
COPY packages/telemetry ./packages/telemetry
COPY packages/auth ./packages/auth
COPY apps/emoney-service ./apps/emoney-service
RUN npm install
WORKDIR /app/apps/emoney-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3035
CMD ["npx", "tsx", "src/main.ts"]
