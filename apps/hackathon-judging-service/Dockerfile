FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY packages/db ./packages/db
COPY apps/hackathon-judging-service ./apps/hackathon-judging-service
RUN npm install
WORKDIR /app/apps/hackathon-judging-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3020
CMD ["npx", "tsx", "src/main.ts"]
