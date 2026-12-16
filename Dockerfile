FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /srv
COPY package*.json tsconfig.json ./
COPY prisma prisma
RUN npm ci && npm run generate
COPY apps apps
COPY packages packages
COPY docs/openapi.yaml docs/openapi.yaml
RUN npm run build
USER node
CMD ["sh","-c","npm run migrate && exec node dist/apps/backend/main.js"]
