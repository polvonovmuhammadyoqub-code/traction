# PostgreSQL storage

Use PostgreSQL 17 and run npm run migrate. Prisma reads DATABASE_URL. The initial migration creates User, Session, RecordItem and Audit. The second adds session families. Never reset a populated deployment to apply a migration.

|Table|Ownership and invariants|
|---|---|
|User|Unique lowercased email, bcrypt hash, name, timezone, language and currency. Deletion cascades.|
|Session|User foreign key, unique SHA-256 digest, family UUID, absolute expiry and revoked state.|
|RecordItem|User foreign key, UUID, collection kind, JSONB data, due timestamp and creation/update timestamps.|
|Audit|User foreign key, action, target UUID as text, optional progress and creation time.|

Indexes cover owner and kind with creation time, JSONB, due work and activity history. Prisma stores instants in UTC. Ledger dates and goal deadlines are local calendar dates. Amounts are validated decimal strings converted to bigint hundredths for arithmetic. A wallet is an account with type wallet. Balances derive from transactions.

Application code enforces references inside JSONB under a user lock. Accounts must match transaction currency. A referenced record cannot be deleted. Goal dependencies and task parents cannot form cycles. Editing JSONB directly bypasses validation. Schema changes to existing payloads require explicit backfills.

For a demo register demo@example.invalid on an empty development instance with a newly generated password, then run npm run seed. It inserts a wallet, goal and task only when the account has no records.

Use pg_dump in custom format and test pg_restore against an isolated database. Encrypt dumps, restrict access and expire backups according to the deployment retention policy.
