// Runs from a fresh ZIP or a Git checkout. Only Docker Compose needs dependencies.
import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";

export function configure(folder, env = process.env) {
  // Compose already prefers explicit shell variables. Do not copy those values to disk.
  if (env.POSTGRES_PASSWORD || env.JWT_SECRET) return false;
  const secret = () => randomBytes(32).toString("hex");
  const values = [
    "POSTGRES_PASSWORD=" + secret(),
    "JWT_SECRET=" + secret(),
    "SINGLE_USER=true",
    "",
  ];
  try {
    writeFileSync(join(folder, ".env"), values.join("\n"), {
      mode: 0o600,
      flag: "wx",
    });
    return true;
  } catch (error) {
    if (error.code === "EEXIST") return false;
    throw error;
  }
}

export async function ready(origin) {
  try {
    const options = {
      signal: AbortSignal.timeout(2500),
      redirect: "error",
      cache: "no-store",
    };
    const status = await fetch(origin + "/api/v1/ready", options);
    if (!status.ok || (await status.json()).data !== "ready") return false;
    const page = await fetch(origin + "/assistant", options);
    return (
      page.ok &&
      page.headers.get("content-type")?.includes("text/html") &&
      (await page.text()).includes('id="root"')
    );
  } catch {
    return false;
  }
}

const run = (args, stdio = "ignore") =>
  spawnSync("docker", args, { cwd: import.meta.dirname, stdio }).status === 0;
async function start() {
  if (!run(["compose", "version"]) || !run(["info"])) {
    throw Error(
      "Docker Desktop yoki Docker Compose ishga tushganini tekshiring.",
    );
  }
  if (configure(import.meta.dirname)) {
    console.log(
      "Mahalliy .env yaratildi. Uni shaxsiy saqlang. Baza bilan birga zaxiralang.",
    );
  }
  if (!run(["compose", "config", "--quiet"])) {
    throw Error(
      "Docker sozlamalarini tekshiring. POSTGRES_PASSWORD va JWT_SECRET talab etiladi. Mavjud .env saqlandi.",
    );
  }
  if (!run(["compose", "up", "-d", "--build"], "inherit")) {
    throw Error(
      "Ilova ishga tushmadi. Docker xabarlari, bo‘sh disk joyi, 3000 va 5433 portlarini tekshiring.",
    );
  }
  const origin = "http://127.0.0.1:3000";
  for (let i = 0; i < 60; i++) {
    if (await ready(origin)) {
      console.log("NEXORA tayyor. Brauzerda oching → " + origin + "/");
      return;
    }
    await sleep(1000);
  }
  throw Error(
    "Server hali tayyor emas. docker compose ps yordamida xizmatlarni tekshiring.",
  );
}

if (import.meta.main)
  start().catch((error) => {
    console.error(
      error.code
        ? "Sozlamani saqlab bo‘lmadi. Papkaga yozish ruxsatini tekshiring."
        : error.message,
    );
    process.exitCode = 1;
  });
