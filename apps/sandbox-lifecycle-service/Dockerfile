FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY packages/db ./packages/db
COPY packages/auth ./packages/auth
COPY apps/sandbox-lifecycle-service ./apps/sandbox-lifecycle-service
RUN npm install
WORKDIR /app/apps/sandbox-lifecycle-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3006
CMD ["npx", "tsx", "src/main.ts"]
