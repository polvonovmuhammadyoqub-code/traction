# NEXORA OS maintenance

Keep backend work in apps/backend, shared Zod contracts in packages/shared and Prisma changes in prisma. Leave existing UI files to the frontend team. Use only the traction remote.

Enforce ownership in every query. Serialize related writes with the user row lock. Avoid logging request bodies, tokens or credentials. Never add payment execution or external AI. Use synthetic fixtures only.

Run npm run generate, npm run spec, npm run lint, npm run typecheck, npm test and npm run build. See README for the empty database requirement. Commit schema migrations and regenerated docs/openapi.yaml together.
