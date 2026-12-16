# NEXORA OS — Frontend Integration Guide

## Base Configuration

- `VITE_API_BASE_URL`: Defaults to `http://127.0.0.1:3000/api/v1`
- `VITE_ENABLE_MOCKS`: Defaults to `false`

## Implemented API Client Capabilities

Located in `apps/web/src/services/api.ts`:
- In-memory token storage via Zustand (`useAuthStore`) — no tokens in `localStorage`.
- Automatic `Authorization: Bearer <accessToken>` header injection.
- Serialized token refresh on `401` via `POST /auth/refresh` with single retry.
- Request timeout (`15000ms` default) and `AbortSignal` support.
- Standard `{"data": ...}` unwrapping and `ApiError` normalization from `{"error": {"code", "message"}}`.

## Required Backend Endpoints

### Authentication & Profile
- `POST /auth/login` -> `{ accessToken, refreshToken, sessionId }`
- `POST /auth/register` -> `{ accessToken, refreshToken, sessionId }`
- `POST /auth/refresh` -> `{ accessToken, refreshToken, sessionId }`
- `DELETE /sessions/{id}` -> revoke session on logout
- `GET /me`, `PUT /me`, `DELETE /me`

### Collections (`/records/{kind}`)
- Finance: `accounts`, `categories`, `transactions`, `expenses`, `subscriptions`, `budgets`, `savings`
- Traction: `goals`, `milestones`
- Planner: `tasks`, `events`, `reviews`
- Startup: `projects`, `roadmaps`, `customers`, `meetings`
- Education: `subjects`, `homework`, `exams`, `courses`, `competitions`, `study`, `learning`
- Memory & Knowledge: `preferences`, `notes`, `ideas`, `journal`
- Automation & Agent: `jobs`, `notifications`, `chat`

### Intelligence & Reports
- `POST /agent` & `POST /agent/{id}/confirm`
- `GET /reports`
- `GET /schedule`

## Missing / Pending Backend Capabilities

1. **External Integrations**: Google Calendar, Telegram Bot, and GitHub OAuth connectors are currently marked as `Backend kutilmoqda` in `/integrations`.
2. **Document Vault File Upload**: Multipart file upload/download endpoints for `/records/documents` are pending backend storage configuration.
3. **AI Streaming**: `POST /agent` currently uses request/response; SSE streaming can be added when backend supports it.
