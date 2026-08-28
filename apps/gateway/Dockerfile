FROM node:22-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev=false
COPY tsconfig.json ./
COPY src ./src
RUN npx tsc -p tsconfig.json || true
EXPOSE 3000
CMD ["npx", "tsx", "src/main.ts"]
