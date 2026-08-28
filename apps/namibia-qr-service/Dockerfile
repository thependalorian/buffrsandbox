FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY packages/db ./packages/db
COPY packages/auth ./packages/auth
COPY packages/telemetry ./packages/telemetry
COPY apps/namibia-qr-service ./apps/namibia-qr-service
RUN npm install
WORKDIR /app/apps/namibia-qr-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3014
CMD ["npx", "tsx", "src/main.ts"]
