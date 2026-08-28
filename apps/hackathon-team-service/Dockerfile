FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY packages/db ./packages/db
COPY apps/hackathon-team-service ./apps/hackathon-team-service
RUN npm install
WORKDIR /app/apps/hackathon-team-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3018
CMD ["npx", "tsx", "src/main.ts"]
