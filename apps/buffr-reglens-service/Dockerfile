FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY packages/db ./packages/db
COPY apps/buffr-reglens-service ./apps/buffr-reglens-service
RUN npm install
WORKDIR /app/apps/buffr-reglens-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3021
CMD ["npx", "tsx", "src/main.ts"]
