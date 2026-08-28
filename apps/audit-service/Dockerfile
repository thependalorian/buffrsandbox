FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY packages/db ./packages/db
COPY apps/audit-service ./apps/audit-service
RUN npm install
WORKDIR /app/apps/audit-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3012
CMD ["npx", "tsx", "src/main.ts"]
