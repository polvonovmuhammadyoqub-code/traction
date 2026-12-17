import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEnv } from "node:util";
import { tmpdir } from "node:os";
import {
  mkdtempSync,
  readFileSync,
  writeFileSync,
  readdirSync,
  rmSync,
} from "node:fs";
import { join } from "node:path";
import { createServer } from "node:http";
import { configure, ready } from "../start-local.mjs";

function fixture(t) {
  const folder = mkdtempSync(join(tmpdir(), "nexora-start-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  return folder;
}

test("first start creates independent secrets once", (t) => {
  const root = fixture(t),
    file = join(root, ".env");
  assert.equal(configure(root, {}), true);
  const before = readFileSync(file, "utf8");
  const values = parseEnv(before);
  assert.equal(values.SINGLE_USER, "true");
  assert.match(values.JWT_SECRET, /^[a-f0-9]{64}$/);
  assert.match(values.POSTGRES_PASSWORD, /^[a-f0-9]{64}$/);
  assert.notEqual(values.JWT_SECRET, values.POSTGRES_PASSWORD);
  assert.equal(configure(root, {}), false);
  assert.equal(readFileSync(file, "utf8"), before);
});

test("respects existing or incomplete local configuration and process variables", (t) => {
  const root = fixture(t);
  assert.equal(configure(root, { JWT_SECRET: "test" }), false);
  assert.deepEqual(readdirSync(root), []);
  const file = join(root, ".env");
  writeFileSync(file, "SINGLE_USER=true\n");
  assert.equal(configure(root, {}), false);
  assert.equal(readFileSync(file, "utf8"), "SINGLE_USER=true\n");
});

test("requires a healthy API and the web UI", async (t) => {
  let serveApp = false,
    healthy = true;
  const server = createServer((req, res) => {
    if (req.url === "/api/v1/ready") {
      res.writeHead(healthy ? 200 : 503, {
        "Content-Type": "application/json",
      });
      res.end(JSON.stringify({ data: healthy ? "ready" : "down" }));
    } else {
      res.writeHead(serveApp ? 200 : 404, { "Content-Type": "text/html" });
      res.end(serveApp ? '<div id="root"></div>' : "");
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const origin = "http://127.0.0.1:" + server.address().port;
  assert.equal(await ready(origin), false);
  serveApp = true;
  assert.equal(await ready(origin), true);
  healthy = false;
  assert.equal(await ready(origin), false);
});
