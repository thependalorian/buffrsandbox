FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY packages/db ./packages/db
COPY packages/auth ./packages/auth
COPY apps/marketplace-service ./apps/marketplace-service
RUN npm install
WORKDIR /app/apps/marketplace-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3009
CMD ["npx", "tsx", "src/main.ts"]
