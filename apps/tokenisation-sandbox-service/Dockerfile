FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY packages/db ./packages/db
COPY packages/auth ./packages/auth
COPY packages/telemetry ./packages/telemetry
COPY apps/tokenisation-sandbox-service ./apps/tokenisation-sandbox-service
RUN npm install
WORKDIR /app/apps/tokenisation-sandbox-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3039
CMD ["npx", "tsx", "src/main.ts"]
