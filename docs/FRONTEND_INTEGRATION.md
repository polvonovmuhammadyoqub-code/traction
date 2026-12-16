# Frontend integration

Use http://127.0.0.1:3000/api/v1 in development. Set CORS_ORIGINS to the exact frontend origins separated by commas. The existing Tejim interface still uses localStorage. No automatic data migration runs.

Import Input, Item, Profile, Result, Tokens, Report, Schedule and schemas from packages/shared/index.ts. Install Zod 4 in any independent client workspace. Use schemas for form validation and the OpenAPI document for endpoint discovery.

1. Register once or log in. Hold tokens in memory or a trusted server-side session. Send Authorization: Bearer <accessToken> for protected requests.
2. On expiry serialize refresh requests across clients sharing a token. Replace both tokens and sessionId atomically. Retry the original request once. A failed refresh requires login.
3. On logout call DELETE /sessions/{sessionId} and clear local state.
4. Render user text as plain text. Keep tokens and private records out of browser logs, URLs and analytics.

Example request after login

    const response = await fetch(base + "/records/tasks", {
      method: "POST",
      headers: { Authorization: "Bearer " + accessToken, "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Review notes", priority: "high" })
    })
    const result = await response.json()
    if (!response.ok) throw new Error(result.error.message)
    const task = result.data

PUT accepts a complete inner data object. Omitted defaulted fields reset. Use YYYY-MM-DD for dates and ISO UTC timestamps ending in Z for timed actions. Schedule slots use epoch milliseconds. Free intervals use ISO timestamps. Availability spans the whole local day. Money uses decimal strings and separate UZS and USD totals. Language codes are uz, ru and en. Translate client labels and messages locally.

Show the parsed action before enabling agent confirmation. Poll /records/notifications for scheduled results. Handle CSV downloads as attachments and prompt before destructive operations.
