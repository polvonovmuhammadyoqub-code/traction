FROM node:24-bookworm-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /srv

FROM base AS voice
WORKDIR /srv/reader
COPY reader/package.json reader/models.mjs ./
COPY reader/public ./public
RUN npm install --ignore-scripts --no-fund --no-audit && node models.mjs

FROM base AS build
# Only source files and lockfiles are included by .dockerignore.
COPY . .
RUN npm ci && npm run generate && npm ci --prefix apps/web \
    && npm run build && npm run build --prefix apps/web \
    && mkdir -p /release/apps/web /release/docs \
    && mv dist node_modules package*.json prisma /release/ \
    && mv apps/web/dist /release/apps/web/ \
    && mv docs/openapi.yaml /release/docs/ \
    && chmod -R a+rX /release

FROM base
COPY --from=build /release/ ./
COPY --from=voice /srv/reader/dist/ ./apps/web/dist/ovoz/
ENV SERVE_WEB=true NODE_ENV=production
USER node
CMD ["sh","-c","npm run migrate && exec node dist/apps/backend/main.js"]
