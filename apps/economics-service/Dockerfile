FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY packages/db ./packages/db
COPY packages/telemetry ./packages/telemetry
COPY packages/auth ./packages/auth
COPY apps/economics-service ./apps/economics-service
RUN npm install
WORKDIR /app/apps/economics-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3038
CMD ["npx", "tsx", "--tsconfig", "tsconfig.json", "src/main.ts"]
