# syntax=docker/dockerfile:1
# The admin console for production. Built from the repository root, because the console imports
# the shared packages in packages/ as source:
#
#   docker build -f admin/Dockerfile --build-arg NEXT_PUBLIC_API_URL=https://api.<domain> .
#
# civic-backend's deploy/docker-compose.prod.yml builds it this way and passes every build arg.

# ── Build stage ───────────────────────────────────────────────────────────────
FROM node:24.23-bookworm-slim AS builder
WORKDIR /src

# NEXT_PUBLIC_* values are compiled into the browser bundle, so they are build arguments, and
# changing one means rebuilding the image. None of them is a secret.
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_AUTH_MODE=cookie
ARG NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=
ARG NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID=
ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID=
ARG NEXT_PUBLIC_SENTRY_DSN=
ARG NEXT_PUBLIC_SENTRY_ENVIRONMENT=production
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_PUBLIC_AUTH_MODE=$NEXT_PUBLIC_AUTH_MODE \
    NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=$NEXT_PUBLIC_GOOGLE_MAPS_API_KEY \
    NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID=$NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID \
    NEXT_PUBLIC_GOOGLE_CLIENT_ID=$NEXT_PUBLIC_GOOGLE_CLIENT_ID \
    NEXT_PUBLIC_SENTRY_DSN=$NEXT_PUBLIC_SENTRY_DSN \
    NEXT_PUBLIC_SENTRY_ENVIRONMENT=$NEXT_PUBLIC_SENTRY_ENVIRONMENT \
    NEXT_TELEMETRY_DISABLED=1

# The lockfile and every workspace manifest first, so the install layer is reused until a
# dependency changes. The whole workspace is installed because npm resolves it as one tree.
COPY package.json package-lock.json ./
COPY admin/package.json admin/
COPY mobile/package.json mobile/
COPY packages/ packages/
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

# scripts/ holds copy-maplibre-worker.mjs, which the console's prebuild step runs.
COPY scripts/ scripts/
COPY admin/ admin/
RUN npm run build --workspace admin

# ── Runtime stage ─────────────────────────────────────────────────────────────
FROM node:24.23-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000

# The standalone server keeps the monorepo layout (outputFileTracingRoot is the repository root),
# so the console's server is admin/server.js. Static files are not traced and are copied beside it.
COPY --from=builder --chown=node:node /src/admin/.next/standalone ./
COPY --from=builder --chown=node:node /src/admin/.next/static ./admin/.next/static
COPY --from=builder --chown=node:node /src/admin/public ./admin/public

USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:3000/login').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "admin/server.js"]
