FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY packages/db ./packages/db
COPY apps/identity-service ./apps/identity-service
RUN npm install
WORKDIR /app/apps/identity-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3001
CMD ["npx", "tsx", "src/main.ts"]
