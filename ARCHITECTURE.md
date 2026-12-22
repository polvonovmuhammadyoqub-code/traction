# NEXORA OS architecture

The Express 5 process serves /api/v1 and runs a minute timer. main.ts owns process lifecycle. app.ts wires middleware, the REST adapters, CSV and command handling. auth.ts issues sessions and checks live access. domain.ts centralizes relationship checks, reporting and schedule calculations. automation.ts runs due work. The process makes no banking requests. When GEMINI_API_KEY is set it calls Gemini for assistant questions and the daily report. daily.ts writes that report at 20:00 in the profile timezone and push.ts notifies the owner's devices. office.ts queues work for agents and never calls them.

office.mjs runs on the owner's computer. It signs in like any client, claims queued work every three seconds and starts the Claude Code or Antigravity program or calls a model API. analyst.mjs gives the Traction agent read-only tools over git and the /startups summary. The claim doubles as a heartbeat held in server memory, so one server process and one runner are supported. The director may delegate for up to three rounds.

A shared Zod registry defines the 29 writable collections. Resource handlers validate complete records, check owner-scoped links, detect cycles and persist each change with an audit event. PostgreSQL stores JSONB payloads alongside typed ownership, time and indexing columns. Read-only chat and notification content originates from application code. Clients may delete these records.

Writes and multi-query reads use a per-user PostgreSQL row lock. The lock also serializes confirmation and scheduled recurrence with API edits. A separate table lock serializes signup. Sessions rotate in a transaction, retaining retired digests for replay detection.

The worker checks up to 50 due records per user per tick. It advances one occurrence per record, appends in-app notifications and logs recurring ledger entries. Missed occurrences catch up over subsequent ticks. Recurring tasks advance in place. Plans are evaluated in the profile timezone.

This design targets a private installation. Reports, search and relationship checks can load whole user datasets. See [database](docs/DATABASE.md) and [security](docs/SECURITY.md).
