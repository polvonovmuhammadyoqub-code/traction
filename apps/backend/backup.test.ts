import { it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Only use a fresh Compose project on a disposable GitHub-hosted runner.
it.skipIf(process.env.GITHUB_ACTIONS !== "true" || process.env.RUNNER_ENVIRONMENT !== "github-hosted")(
  "recovers a PostgreSQL backup separately and rejects damaged ciphertext",
  () => {
    const dir = mkdtempSync(join(tmpdir(), "backup-"));
    const key = join(dir, "key");
    const secret = () => randomBytes(32).toString("hex");
    writeFileSync(key, secret(), { mode: 0o600 });
    const env = {
      ...process.env,
      POSTGRES_PASSWORD: secret(),
      JWT_SECRET: secret(),
      COMPOSE_PROJECT_NAME: "check" + secret().slice(0, 12),
      BACKUP_DIR: dir,
      BACKUP_KEY_FILE: key,
      GNUPGHOME: dir,
    };
    const run = (command: string, ...args: string[]) =>
      execFileSync(command, args, { env, encoding: "utf8", stdio: "pipe" }).trim();
    const sql = (database: string, query: string) =>
      run("docker", "compose", "exec", "-T", "db", "psql", "-U", "nexora", "-d", database, "-Atc", query);
    const backup = (...args: string[]) => run("bash", "scripts/backup.sh", ...args);
    run("docker", "compose", "up", "-d", "--wait", "db");
    sql("nexora", "CREATE TABLE sample (n int); INSERT INTO sample VALUES (1)");
    const file = backup();
    sql("nexora", "INSERT INTO sample VALUES (2)");
    const copy = backup("restore-copy", file);
    expect(copy).toMatch(/^nexora_restore_[a-f0-9]+$/);
    expect(sql(copy, "SELECT count(*) FROM sample")).toBe("1");
    expect(sql("nexora", "SELECT count(*) FROM sample")).toBe("2");
    const bytes = readFileSync(file);
    bytes[bytes.length - 1] ^= 1;
    const broken = join(dir, "damaged");
    writeFileSync(broken, bytes);
    expect(() => backup("verify", broken)).toThrow();
  },
  120000,
);
