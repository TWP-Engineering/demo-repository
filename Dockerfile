FROM node:22-alpine AS base

FROM base AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
# Real secrets are injected at container runtime by the host platform, not
# available at image build time - schema validation runs on module import,
# so it must be skipped here and left to run for real when the server starts.
ENV SKIP_ENV_VALIDATION=1
# Default V8 heap ceiling is too low for this project's type-check step on
# memory-constrained build hosts, causing OOM crashes mid-build.
ENV NODE_OPTIONS=--max-old-space-size=6144
RUN npm run build

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/next.config.ts ./next.config.ts
COPY drizzle ./drizzle
COPY scripts ./scripts

RUN chown -R nextjs:nodejs /app
USER nextjs

EXPOSE 3000

# Applies any pending migrations against DATABASE_URL before serving traffic -
# needed because the production database is only reachable from inside this
# network, not from outside where migrations would normally be run manually.
CMD ["sh", "-c", "node scripts/migrate.mjs && npm start"]
