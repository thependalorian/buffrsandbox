FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY packages/db ./packages/db
COPY packages/auth ./packages/auth
COPY apps/synthetic-data-service ./apps/synthetic-data-service
RUN npm install
WORKDIR /app/apps/synthetic-data-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3008
CMD ["npx", "tsx", "src/main.ts"]
