FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY packages/db ./packages/db
COPY apps/host-bank-service ./apps/host-bank-service
RUN npm install
WORKDIR /app/apps/host-bank-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3002
CMD ["npx", "tsx", "src/main.ts"]
