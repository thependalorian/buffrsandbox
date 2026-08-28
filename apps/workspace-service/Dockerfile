FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY packages/db ./packages/db
COPY packages/auth ./packages/auth
COPY apps/workspace-service ./apps/workspace-service
RUN npm install
WORKDIR /app/apps/workspace-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3010
CMD ["npx", "tsx", "src/main.ts"]
