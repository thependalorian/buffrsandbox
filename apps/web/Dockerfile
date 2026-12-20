# The console (Next.js standalone server). Build context is the repository root: docker compose build web.
# NEXT_PUBLIC_API_URL and WORKSPACE_FRAME_ORIGINS are read at build time (they shape the Content-Security-Policy); GATEWAY_URL is read at run time.
FROM node:24.9.0-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/db/package.json packages/db/
COPY packages/auth/package.json packages/auth/
COPY packages/telemetry/package.json packages/telemetry/
COPY packages/audit/package.json packages/audit/
COPY packages/events/package.json packages/events/
COPY packages/contracts/package.json packages/contracts/
COPY packages/institution-packs/package.json packages/institution-packs/
COPY packages/open-banking-core/package.json packages/open-banking-core/
COPY packages/money/package.json packages/money/
COPY packages/service-kit/package.json packages/service-kit/
COPY packages/ui/package.json packages/ui/
COPY apps/web/package.json apps/web/

RUN npm ci --workspace=@buffrsandbox/web --include-workspace-root --ignore-scripts

COPY brand brand
COPY scripts/sync-brand-fonts.mjs scripts/
COPY packages packages
COPY apps/web apps/web
# The browser tests need the whole stack and are not part of the image.
RUN rm -rf apps/web/live apps/web/test-results

ARG NEXT_PUBLIC_API_URL=http://localhost:3000
ARG WORKSPACE_FRAME_ORIGINS=
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL WORKSPACE_FRAME_ORIGINS=$WORKSPACE_FRAME_ORIGINS NEXT_OUTPUT=standalone NEXT_TELEMETRY_DISABLED=1
WORKDIR /app/apps/web
RUN npm run build

FROM node:24.9.0-alpine
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3100 HOSTNAME=0.0.0.0
WORKDIR /app
COPY --from=build /app/apps/web/.next/standalone ./
COPY --from=build /app/apps/web/.next/static apps/web/.next/static
COPY --from=build /app/apps/web/public apps/web/public
USER node
EXPOSE 3100
CMD ["node", "apps/web/server.js"]
