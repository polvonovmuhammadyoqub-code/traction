# API reference

All paths below are relative to /api/v1. Explore /docs/ or download /openapi.json. The checked-in [OpenAPI 3.1 file](openapi.yaml) uses JSON syntax, valid YAML. Run npm run spec after contract changes.

Success responses wrap values in {"data":...}. CSV and OpenAPI downloads return raw content. Errors use {"error":{"code":"HTTP_400","message":"Invalid title"}}. Expect 400 for validation, 401 for authentication, 403 for closed registration, 404 for absent resources, 409 for conflicts, 422 for broken relationships and 429 for rate limits.

|Method and path|Purpose|
|---|---|
|GET /health, /ready|Process and database probes|
|POST /auth/register, /auth/login|Email and password, plus name for signup. Return both tokens and sessionId.|
|POST /auth/refresh|Send refreshToken once to rotate both tokens|
|GET /sessions, DELETE /sessions/{id}|List active sessions or revoke a family|
|GET, PUT /me|Read profile or replace name, language, timezone and currency|
|GET /export, DELETE /me|Download profile, records and activity or erase all user data with {"confirm":"DELETE"}|
|GET, POST /documents|List owner metadata or upload one file|
|GET, PUT, DELETE /documents/{id}|Download with base64 payload, replace metadata or remove a file|
|GET /activity|Audit and goal progress history, optional target UUID, page and limit|
|GET /reports|Optional date, period and projectId. Period accepts day, week, month or year.|
|GET /schedule|Optional date. Returns occupied slots, conflicting ID pairs, free intervals and free minutes.|
|GET /transactions.csv, POST /import|Download ledger or send {"csv":"..."} for atomic import|
|POST /agent, /agent/{id}/confirm|Parse a command or execute a stored proposal|

## Documents

POST /documents accepts title (without extension), category, tags, archived, mime and base64 without a data URL prefix. Metadata updates accept title, category, tags and archived. File bytes are immutable. PNG, JPEG and PDF up to 5 MiB are supported. Each user can store up to 500 documents and 100 MiB including archived entries. Limit violations return 413 and an unknown or inaccessible ID returns 404. GET /export contains metadata only.

## Collections

GET and POST /records/{kind} list and create. GET, PUT and DELETE /records/{kind}/{id} read, fully replace and delete. Send the inner payload directly. The response includes id, kind, data, createdAt and updatedAt. Chat and notifications allow read and delete only.

|Area|Kinds|
|---|---|
|Finance|accounts, categories, transactions, expenses (recurring), subscriptions, budgets, savings|
|Traction|goals, milestones and tasks with goalId or parentId|
|Planner|tasks, events, reviews|
|Startup|projects, roadmaps, customers, meetings, permissions, milestones and project-linked transactions|
|Education|subjects, homework, exams, courses, competitions, study, learning|
|Memory|preferences, notes, ideas, journal|
|Health|health (dated logs), healthProfile (one optional profile per owner)|
|Automation and agent|jobs, notifications, chat|

Lists accept page starting at 1, limit from 1 to 100 (default 25), q for case-insensitive JSON search, projectId, accountId, categoryId and inclusive from/to filters on the date field. Results are newest first.

CSV requires the exact header below. Leave optional references empty. Import supports 1 to 500 rows and 200000 characters per request. Reimporting adds new entries.

    title,amount,currency,accountId,categoryId,projectId,type,date

Reports default to the current local month. Weeks begin Monday. Income, expense and net cover the requested period. Balances include entries through its end. Budgets use the selected calendar month. Customer, task and progress metrics reflect current state across all dates. Project filtering restricts the ledger and metrics to that project.

Create jobs with title, next (UTC timestamp), repeat (day, week, month or year) and type (morning, evening, weekly, monthly or deadline). Reports describe the period containing the scheduled occurrence. Read results in notifications.

## Local commands

POST /agent with a text field containing one of these forms. Replace placeholders with actual values.

    task Review notes
    goal week Read two chapters
    progress <goalUUID> 50
    income 250000 UZS <accountUUID> Demo income
    expense 5.25 USD <accountUUID> Lunch
    report month

The stored chat record contains the parsed action or report. Confirm using the chat ID. A second confirmation returns 409. Delete the unconfirmed chat entry to discard it.

### Uzbek text and speech transcripts

Send one command per POST /agent as JSON, for example {"text":"Ertaga soat 15:00 da uchrashuv"}. Speech recognition and playback belong to the client. The server accepts text only. No external AI is called.

- Bugun nima qilishim kerak? / Ertangi rejam — timed slots and unscheduled tasks due that day, in profile time. The briefing lists up to 20 items and the spoken summary covers the first five.
- Haftalik hisobot / Bu oy qancha pul sarfladim? — existing report structure.
- Vazifa: Kitob o‘qish / Yangi loyiha Atlas — task or project proposal.
- Ertaga soat 15:00 da uchrashuv — one hour proposal in profile time. Check conflict before offering confirmation. Skipped, ambiguous and past times require clarification.
- Transportga 25,5 ming so‘m ketdi / Kecha 200 dollar topdim — transaction proposal. Use digits. Ming and million default to UZS. A single matching account is required.

Read data.data.action from the JSON response. Display the complete input before explicit confirmation. Optional reply is display text, never an instruction. A help, briefing or report response alone has no confirmable action. Never resubmit a transcript to retry confirmation. Reuse the chat ID. A second confirmation returns 409.

### Mobile retries and undo

Generate a fresh UUID for each deliberate command. Send it as Idempotency-Key on POST /agent. Reuse that UUID and identical text only on retries. While the chat exists the server returns the original chat for the same owner. Different text with the same key returns 409. Deleting the chat also deletes its retry and undo history. Never auto-confirm on retry.

After explicit user confirmation, POST /agent/{id}/undo with {"recordId":"<created record UUID>"} using the original chat ID. This removes an unchanged and unreferenced agent creation within 10 minutes of confirmation. It does not reverse edits, delete other records or reopen the proposal. Returns {"data":{"undone":true,"recordId":"..."}}. A stale, mismatched or repeated undo returns 409.

Additional examples for POST /agent

- Transportga yigirma besh ming so‘m ketdi — supports Uzbek number words 1–999 before a currency, ming or million.
- Qayd: Kitob o‘qish / G‘oya: Yangi mahsulot — proposes a note or idea.
- Startaplarimni ko‘rsat — up to 20 projects with open task and customer counts from local records. The reply summarizes up to five.
- Bu oy qancha sarfladim? — includes a spoken summary with separate currency totals.

Telegram demo is a test-only in-memory fixture in apps/backend/telegram-demo.ts. It cannot read chats, send messages or authenticate. No live provider is enabled.

## Additional planner and agent behavior

Schedule slots include the record title and kind. Slot times are clipped to the requested local day. Jobs default to enabled. Set enabled to false with a full PUT payload to pause a job. Quarterly goals use period quarter. A project can have a stage, progress and stack, and customers can have company and email.

- Ochiq vazifalar, Maqsadlarim, Mijozlarim request briefings.
- Haftalik maqsad: Yangi dars proposes a goal. Commands can start with Polvonovvs Agent or Nexora.
- Xotira: Rang returns only the matching preference ID when exactly one approved entry matches. Recheck approval before rendering the value.
- Kamerani och is handled entirely in the web client.

## Health diary

The web page /health is separate from the API readiness probes. The web app interprets Health drafts on the client and waits for confirmation before submitting structured records.

- GET /records/health accepts from and to as inclusive local dates. POST a date, items array and optional note. At least one item or a nonempty note is required. Example payload is `{"date":"2026-03-15","items":[{"id":"egg","qty":2,"unit":"piece"},{"id":"run","qty":30,"unit":"minute"}]}`.
- Each item has a catalog ID and one of its allowed units. Amounts must be positive. A missing food amount is left uncounted. Activities need minutes and water needs milliliters. Energy estimates are derived from the catalog on the device. The API rejects client-supplied calorie totals.
- POST /records/healthProfile accepts any nonempty subset of age, heightCm and weightKg. A duplicate returns 409. Use the existing record ID for updates. Deleting the profile preserves the diary.
- Both kinds use the authenticated records API, the existing user lock and the same private JSON export. The application does not add field-level encryption. See the [Health guide](HEALTH.md) for units, privacy, sources and limitations.
