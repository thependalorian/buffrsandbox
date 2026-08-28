FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY packages/db ./packages/db
COPY apps/hackathon-submission-service ./apps/hackathon-submission-service
RUN npm install
WORKDIR /app/apps/hackathon-submission-service
RUN npx tsc -p tsconfig.json || true
EXPOSE 3019
CMD ["npx", "tsx", "src/main.ts"]
