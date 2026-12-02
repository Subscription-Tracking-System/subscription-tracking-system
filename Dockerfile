# Multi-stage Dockerfile for Subscription Tracking System (Frontend + Backend + SQLite)
# Requires Node.js 22.13+ for the built-in node:sqlite module.

# ------------------------------------------------------------------------------
# Stage 1: Build the React + Vite frontend
# ------------------------------------------------------------------------------
FROM node:22-alpine AS frontend-builder

WORKDIR /build/frontend

COPY src/frontend/package*.json ./
RUN npm ci

COPY src/frontend/ ./
RUN npm run build

# ------------------------------------------------------------------------------
# Stage 2: Type-check and compile the TypeScript Express backend
# ------------------------------------------------------------------------------
FROM node:22-alpine AS backend-builder

WORKDIR /build/backend

COPY src/backend/package*.json ./
RUN npm ci

COPY src/backend/ ./
RUN npm run build

# ------------------------------------------------------------------------------
# Stage 3: Production runtime image (non-root, serves UI + API + SQLite)
# ------------------------------------------------------------------------------
FROM node:22-alpine AS runtime

WORKDIR /app

ENV NODE_ENV=production \
    PORT=8000 \
    STATIC_DIR=frontend/dist \
    DB_PATH=/data/subscriptions.db

COPY src/backend/package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=backend-builder /build/backend/dist ./dist
COPY --from=frontend-builder /build/frontend/dist ./frontend/dist

RUN mkdir -p /data && chown -R node:node /app /data

USER node

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 8000) + '/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "--disable-warning=ExperimentalWarning", "dist/server.js"]

# ------------------------------------------------------------------------------
# Stage 3: Production runtime image (non-root, serves UI + API + SQLite)
# ------------------------------------------------------------------------------
FROM node:22-alpine AS runtime

WORKDIR /app

RUN apk add --no-cache sqlite

ENV NODE_ENV=production \
    PORT=8000 \
    STATIC_DIR=frontend/dist \
    DB_PATH=/data/subscriptions.db