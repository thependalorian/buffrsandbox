FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY packages/db ./packages/db
COPY apps/hackathon-event-service ./apps/hackathon-event-service
RUN npm install
WORKDIR /app/apps/hackathon-event-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3011
CMD ["npx", "tsx", "src/main.ts"]
