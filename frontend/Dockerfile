# No `# syntax=docker/dockerfile:1` line on purpose: it makes BuildKit fetch an
# extra frontend image from Docker Hub before the build even starts. Nothing in
# this file needs it, and removing it removes one more network dependency.
#
# The base image is overridable for mirrors and specific architectures:
#   docker compose build --build-arg NODE_IMAGE=...
ARG NODE_IMAGE=node:20-alpine

FROM ${NODE_IMAGE} AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# Try npm's registry first and fall back to a public mirror when it is
# unreachable. The lockfile integrity hashes still verify every package.
# Override NPM_REGISTRY / NPM_FALLBACK_REGISTRIES (comma-separated) as needed.
ARG NPM_REGISTRY
ARG NPM_FALLBACK_REGISTRIES
RUN set -eu; \
    primary="${NPM_REGISTRY:-https://registry.npmjs.org}"; \
    fallbacks="${NPM_FALLBACK_REGISTRIES:-https://mirror-npm.runflare.com}"; \
    registries="$primary $(printf '%s' "$fallbacks" | tr ',' ' ')"; \
    seen=""; installed=0; \
    for registry in $registries; do \
        case " $seen " in *" $registry "*) continue ;; esac; \
        seen="$seen $registry"; \
        echo ">> npm ci using $registry"; \
        if npm ci --ignore-scripts --no-audit --no-fund --registry="$registry"; then \
            installed=1; \
            break; \
        fi; \
        echo ">> WARNING: npm ci from $registry failed; trying next registry" >&2; \
    done; \
    if [ "$installed" -ne 1 ]; then \
        echo ">> ERROR: npm ci failed for all registries:$seen" >&2; \
        exit 1; \
    fi

FROM ${NODE_IMAGE} AS builder
WORKDIR /app
# NEXT_PUBLIC_* values are inlined into the client bundle at build time,
# so they must be build args rather than runtime environment variables.
ARG NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
ARG NEXT_PUBLIC_APP_ENV=production
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_PUBLIC_APP_ENV=$NEXT_PUBLIC_APP_ENV \
    NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate
RUN npm run build

# One-shot tooling image for the optional Prisma demo database:
#   docker compose --profile prisma run --rm prisma-setup
FROM deps AS prisma-tools
COPY prisma ./prisma
CMD ["npx", "prisma", "db", "push", "--skip-generate"]

FROM ${NODE_IMAGE} AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
# Prisma query engine is not always traced into the standalone output
COPY --from=builder --chown=nextjs:nodejs /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder --chown=nextjs:nodejs /app/node_modules/@prisma ./node_modules/@prisma

USER nextjs
EXPOSE 3000

CMD ["node", "server.js"]
