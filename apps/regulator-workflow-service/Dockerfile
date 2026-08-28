FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY packages/db ./packages/db
COPY packages/auth ./packages/auth
COPY apps/regulator-workflow-service ./apps/regulator-workflow-service
RUN npm install
WORKDIR /app/apps/regulator-workflow-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3003
CMD ["npx", "tsx", "src/main.ts"]
