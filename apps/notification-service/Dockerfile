FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY packages/db ./packages/db
COPY apps/notification-service ./apps/notification-service
RUN npm install
WORKDIR /app/apps/notification-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3013
CMD ["npx", "tsx", "src/main.ts"]
