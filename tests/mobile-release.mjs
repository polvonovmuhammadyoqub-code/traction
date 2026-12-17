// Disposable environments only. Never use the developer's Compose project.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { ready } from "../start-local.mjs";

assert.equal(process.env.RUNNER_ENVIRONMENT, "github-hosted");
const secret = () => randomBytes(32).toString("hex");
const env = {
  ...process.env,
  COMPOSE_PROJECT_NAME: "mobile" + secret().slice(0, 12),
  POSTGRES_PASSWORD: secret(),
  JWT_SECRET: secret(),
  REGISTRATION_MODE: "closed",
};
const compose = (...args) =>
  execFileSync("docker", ["compose", ...args], { env, stdio: "inherit" });
const origin = "http://127.0.0.1:3000";
async function waitForApp() {
  for (let i = 0; i < 60; i++) {
    if (await ready(origin)) return;
    await sleep(1000);
  }
  throw Error("Database or assistant page unavailable");
}
const owner = { email: "test@example.invalid", password: secret() };
async function post(path, body, expected) {
  const result = await fetch(origin + "/api/v1/auth/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  assert.equal(result.status, expected);
  return result.json();
}
compose("up", "-d", "--build");
await waitForApp();
await post("register", { ...owner, name: "Test" }, 403);
// Simulate first boot with private server variables. No secrets in CLI arguments.
execFileSync("docker", [
  "compose", "-f", "docker-compose.yml", "-f", "-", "up", "-d",
  "--force-recreate", "--no-deps", "backend",
], {
  env: { ...env, OWNER_EMAIL: owner.email, OWNER_PASSWORD: owner.password },
  input: JSON.stringify({
    services: { backend: { environment: { OWNER_EMAIL: null, OWNER_PASSWORD: null } } },
  }),
  stdio: ["pipe", "inherit", "inherit"],
});
await waitForApp();
await post("login", owner, 200);
env.REGISTRATION_MODE = "closed";
compose("up", "-d", "--force-recreate", "--no-deps", "backend");
await waitForApp();
const { data } = await post("login", owner, 200);
const profile = await fetch(origin + "/api/v1/me", {
  headers: { Authorization: "Bearer " + data.accessToken },
});
assert.equal(profile.status, 200);
console.log("Mobile entry, closed registration and persistent login passed.");
