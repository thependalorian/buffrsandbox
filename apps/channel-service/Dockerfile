FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY packages/db ./packages/db
COPY packages/telemetry ./packages/telemetry
COPY packages/auth ./packages/auth
COPY apps/channel-service ./apps/channel-service
RUN npm install
WORKDIR /app/apps/channel-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3036
CMD ["npx", "tsx", "src/main.ts"]
