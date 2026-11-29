# ==========================================
# STAGE 1: Dependencies
# ==========================================
FROM node:24-alpine AS deps
WORKDIR /app

# Build tools in case better-sqlite3 has no prebuilt binary for this Node version
RUN apk add --no-cache libc6-compat python3 make g++

COPY package*.json ./
RUN npm install --legacy-peer-deps

# ==========================================
# STAGE 2: Builder
# ==========================================
FROM node:24-alpine AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN npm run build

# ==========================================
# STAGE 3: Production Runner
# ==========================================
FROM node:24-alpine AS production
WORKDIR /app

RUN apk add --no-cache curl

ENV NODE_ENV=production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# SQLite lives here; docker-compose mounts a volume over it so data survives deploys
RUN mkdir -p /app/data && chown nextjs:nodejs /app/data
ENV DATA_DIR=/app/data

USER nextjs

EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["node", "server.js"]
