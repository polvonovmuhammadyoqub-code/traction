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

if(process.env.CHECK_UI==="true"){
  const {webkit}=await import("playwright");
  const browser=await webkit.launch();
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    page.on("pageerror",e=>console.log("UI error",e.message.slice(0,100)));
    page.on("requestfailed",r=>console.log("UI failed",new URL(r.url()).pathname.slice(0,65)));
    page.on("console",m=>{if(m.type()==="error")console.log("UI failure",m.text().slice(0,140))});
    await page.goto(origin+"/tasks");
    await page.fill('input[type=email]',owner.email);
    await page.fill('input[type=password]',owner.password);
    await page.tap('button[type=submit]');
    await page.waitForSelector("main");
    await page.goto(origin+"/tasks");
    await page.tap('main form button[type=submit]');
    await page.fill('dialog input[name=title]',"Sinov vazifasi");
    await page.tap('dialog button[type=submit]');
    await page.getByText("Sinov vazifasi",{exact:true}).first().waitFor();
    await page.reload();
    await page.getByText("Sinov vazifasi",{exact:true}).first().waitFor();
    await page.fill('input[aria-label="Vazifa nomi"]',"Tezkor sinov");
    await page.tap('main form button[type=submit]');
    await page.getByText("Tezkor sinov",{exact:true}).first().waitFor();
    await page.goto(origin+"/ovoz/?voice=1");
    await page.waitForSelector('#listen');
    await page.tap('#play');
    await page.waitForSelector('#save:visible',{timeout:90000});
    console.log("WebKit task dialog, quick save, persistence and device voice passed.");
  }finally{await browser.close()}
}
