# NEXORA OS

[O‘zbekcha qo‘llanma · kompyuter va iPhone 13 Pro](docs/IPHONE.md) · [Health kundaligi](docs/HEALTH.md)

Private personal planner with a React web app, accounting, a local Uzbek command interpreter and scheduled reminders. Built with Node.js 24, TypeScript, Express, PostgreSQL 17, Prisma, Zod and Vitest.

[Agentlar ofisi](docs/OFFICE.md)

[Private launch and encrypted backups (Uzbek)](docs/PRIVATE.md)

## Start with Docker Compose

With Docker Compose running and Node.js 24.2 or later, run `node start-local.mjs` from the project root. It creates an owner-only .env on first use where POSIX permissions apply, preserves existing configuration, builds the services and checks both API readiness and the web app. Back up the database and .env before upgrading an existing installation. Keep both private.

For manual setup on a new instance, copy .env.example to .env. Generate two independent values with the following command, one each for POSTGRES_PASSWORD and JWT_SECRET.

    node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"

Run docker compose up --build. Compose supplies the internal database URL and applies migrations. Open [NEXORA](http://127.0.0.1:3000/) and register the owner on loopback. [Swagger UI](http://127.0.0.1:3000/api/v1/docs/) is served on the same port. Single-user mode is enabled by default.

## Run on the host

Set DATABASE_URL in .env to postgresql://nexora:PASSWORD@127.0.0.1:5433/nexora using your generated database password. You can also point it to a dedicated local PostgreSQL database and skip the Compose step.

    docker compose up -d --wait db
    npm ci
    npm run generate
    npm run migrate
    npm run build
    npm ci --prefix apps/web
    npm run build --prefix apps/web
    npm start

For a combined host build set SERVE_WEB=true in the root .env before npm start. The Docker image enables it by default. For development use npm run dev and npm run dev --prefix apps/web in separate terminals. The Vite proxy forwards /api to port 3000. Check /api/v1/ready. The default timezone is Asia/Tashkent, currency UZS and language uz.

## Verify

Use a separate empty migrated test database, set DATABASE_URL to its URL and set TEST_DATABASE=true in the test shell. Keep single-user mode enabled. Tests create and delete synthetic accounts.

    npm run lint
    npm run typecheck
    npm test
    npm run build
    npm run spec
    npm run typecheck --prefix apps/web
    node --test tests/local-start.test.mjs
    npm test --prefix apps/web
    npm run build --prefix apps/web

See [architecture](ARCHITECTURE.md), [API](docs/API.md), [frontend integration](docs/FRONTEND_INTEGRATION.md), [database and demo seed](docs/DATABASE.md), [security](docs/SECURITY.md) and [roadmap](ROADMAP.md).

## Existing Tejim frontend

Keep the repository root private because it may contain .env and database files. Serve only index.html, app.js, plan.js and plan.css from a separate static directory.
O‘zbek tilidagi kunlik rejalashtiruvchi va shaxsiy moliya ilovasi.

- Haftalik jadval va oylik maqsadlarni sozlash
- Bo‘sh vaqtlarga vazifalarni taqsimlash va bajarilishini kuzatish
- Kunlik qaydlar va oylik hisobotlar
- Kirim, xarajat, jamg‘arma va noodatiy xarajatlar tahlili
