# Self-hosted image of the Next.js app (the Vercel alternative).
#
# Build (from a Mac, for an x86 server). The env file is mounted as a secret
# for `next build` only — the home page and sitemap read the database when
# they're prerendered — and is never stored in the image:
#   docker buildx build --platform linux/amd64 \
#     --secret id=dotenv,src=.env.server -t skipdb-web --load .
#
# Run (env vars are read at runtime; --env-file keeps quotes as part of the
# value, so strip the ones `vercel env pull` adds):
#   docker run -d --name skipdb-web --restart unless-stopped \
#     --env-file .env.server -p 127.0.0.1:3005:3000 skipdb-web

# Install and build run natively on the build machine ($BUILDPLATFORM): under
# emulation `next build` crashes. Only the final stage is for the target, so
# native modules (sharp) are installed for both CPUs.
FROM --platform=$BUILDPLATFORM node:24-slim AS deps
WORKDIR /app
RUN corepack enable
# The worker's package.json is part of the pnpm workspace (needed for a frozen
# install); only the app's own dependencies are installed.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY deploy/cloudflare-segments-worker/package.json deploy/cloudflare-segments-worker/
RUN pnpm install --frozen-lockfile --filter skipdb \
    --os=linux --libc=glibc --cpu=x64 --cpu=arm64

FROM --platform=$BUILDPLATFORM node:24-slim AS build
WORKDIR /app
RUN corepack enable
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1 SKIPDB_STANDALONE=1
RUN --mount=type=secret,id=dotenv,target=/app/.env.production.local \
    pnpm build

FROM node:24-slim AS run
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
CMD ["node", "server.js"]
