FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY packages/db ./packages/db
COPY packages/auth ./packages/auth
COPY packages/telemetry ./packages/telemetry
COPY apps/ips-service ./apps/ips-service
RUN npm install
WORKDIR /app/apps/ips-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3029
CMD ["npx", "tsx", "src/main.ts"]
