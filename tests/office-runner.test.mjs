import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  chmodSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { after, test } from "node:test";
import { analyse, tools } from "../analyst.mjs";
import { agents } from "../packages/shared/agents.ts";
import {
  connect,
  detect,
  directorPrompt,
  parsePlan,
  perform,
  settings,
  work,
} from "../office.mjs";

const folder = mkdtempSync(join(tmpdir(), "office-"));
const originalPath = process.env.PATH;
after(() => {
  process.env.PATH = originalPath;
  rmSync(folder, { recursive: true });
});
// Stand-in for the real program. It echoes what it was given.
writeFileSync(
  join(folder, "claude"),
  `#!${process.execPath}
let input = "";
if (process.argv.includes("--version")) process.exit(0);
process.stdin.on("data", (s) => (input += s)).on("end", () => {
  if (input.includes("SLOW")) return setTimeout(() => {}, 60000);
  const director = process.argv.includes("--safe-mode");
  console.log(JSON.stringify({ is_error: input.includes("BROKEN"), result: director
    ? 'Mana: {"reply":"Boshladik","tasks":[{"agent":"gemini","text":"yoz"},{"agent":"director","text":"x"},{"agent":"nobody","text":"x"}]}'
    : process.cwd() + " " + (process.env.JWT_SECRET ?? "clean") }));
});`,
);
chmodSync(join(folder, "claude"), 0o755);
writeFileSync(join(folder, ".env"), "JWT_SECRET=private\nGEMINI_API_KEY=key\n");
const get = settings(folder, {});

test("lists only agents that can run here", async () => {
  process.env.PATH = folder;
  assert.deepEqual(await detect(get), [
    "director",
    "claude",
    "gemini",
    "traction",
  ]);
});
test("accepts only real agents in a plan and survives plain text", () => {
  assert.deepEqual(parsePlan("Salom"), { result: "Salom", tasks: [] });
  assert.deepEqual(parsePlan('{"reply":"ok"}'), { result: "ok", tasks: [] });
  const prompt = directorPrompt({ text: "Salom", steps: [], lastRound: true }, [
    "director",
    "gemini",
  ]);
  assert.match(prompt, /- gemini/);
  assert.doesNotMatch(prompt, /- deepseek|- director/);
  assert.match(prompt, /last turn/);
});
test("runs programs in the workspace without server secrets", async () => {
  process.env.PATH = folder + delimiter + originalPath;
  const options = {
    get,
    connected: ["director", "gemini"],
    workspace: folder,
    signal: new AbortController().signal,
  };
  const plan = await perform(
    { agent: "director", text: "Sayt", steps: [] },
    options,
  );
  assert.deepEqual(plan, {
    result: "Boshladik",
    tasks: [{ agent: "gemini", text: "yoz" }],
  });
  const { result } = await perform({ agent: "claude", text: "Tuzat" }, options);
  assert.match(result, /office-.* clean$/);
  await assert.rejects(perform({ agent: "claude", text: "BROKEN" }, options));
});
test("signs in, refreshes once, reports results and stops cancelled work", async () => {
  process.env.PATH = folder + delimiter + originalPath;
  const seen = { refresh: 0, results: {}, claims: [] };
  const queue = [
    { id: "a", agent: "traction", text: "Bugungi rejam", steps: [] },
    { id: "b", agent: "claude", text: "SLOW", steps: [] },
  ];
  const control = new AbortController();
  const server = createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    body = JSON.parse(body);
    const reply = (status, data) => {
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify(status < 400 ? { data } : { error: { message: "no" } }),
      );
    };
    const path = req.url.replace("/api/v1", "");
    if (path === "/auth/login")
      return reply(200, { accessToken: "old", refreshToken: "r" });
    if (path === "/auth/refresh")
      return (
        seen.refresh++,
        reply(200, { accessToken: "new", refreshToken: "r2" })
      );
    if (req.headers.authorization !== "Bearer new") return reply(401);
    if (path === "/agent")
      return reply(200, { id: "1", data: { action: { reply: "2 ta ish" } } });
    if (path === "/office/claim") {
      seen.claims.push(body);
      if (seen.claims.length > 60) control.abort();
      const cancelled = seen.results.a && body.busy.includes("b") ? ["b"] : [];
      if (seen.results.a && !body.busy.length) control.abort();
      return reply(200, { tasks: queue.splice(0), cancelled });
    }
    seen.results[path.split("/")[2]] = body;
    reply(200, true);
  }).listen(0, "127.0.0.1");
  await new Promise((done) => server.once("listening", done));
  try {
    const api = await connect(
      "http://127.0.0.1:" + server.address().port,
      "a@example.invalid",
      "x",
    );
    await work({
      api,
      get: () => "",
      connected: agents.map((a) => a.id),
      workspace: folder,
      signal: control.signal,
      log() {},
      pause: 50,
    });
  } finally {
    server.close();
  }
  assert.equal(seen.refresh, 1);
  assert.deepEqual(seen.results, {
    a: { ok: true, result: "2 ta ish", tasks: [] },
  });
  assert.ok(
    seen.claims.some((c) => c.busy.includes("b") && !c.idle.includes("claude")),
  );
  assert.deepEqual(seen.claims.at(-1).busy, []);
});
test("Traction reads tracked code but never secrets or files outside", async () => {
  const project = mkdtempSync(join(tmpdir(), "traction-"));
  after(() => rmSync(project, { recursive: true }));
  const git = (...args) =>
    execFileSync(
      "git",
      ["-c", "user.name=t", "-c", "user.email=t@example.invalid", ...args],
      { cwd: project },
    );
  git("init", "-q");
  writeFileSync(join(project, "app.js"), "const total = 1;\n");
  writeFileSync(join(project, ".env"), "KEY=topsecret\n");
  writeFileSync(join(project, "server.key"), "topsecret\n");
  symlinkSync(join(folder, ".env"), join(project, "link.txt"));
  git("add", "-f", ".");
  git("commit", "-qm", "First");
  writeFileSync(join(project, "app.js"), "const total = 2;\n");
  const signal = new AbortController().signal;
  const handlers = tools(project, {
    api: async () => [],
    command: async (c) => c,
    signal,
  });
  assert.equal(
    await handlers.read_file({ path: "app.js" }),
    "1\tconst total = 2;\n2\t",
  );
  for (const path of [".env", "server.key", "link.txt", "../x"])
    await assert.rejects(handlers.read_file({ path }));
  assert.match(await handlers.search_code({ query: "total" }), /app\.js:1/);
  assert.match(await handlers.uncommitted_changes(), /\+const total = 2/);
  const hash = git("rev-parse", "HEAD").toString().trim();
  await assert.rejects(handlers.show_commit({ hash: "--output=x" }));
  for (const output of [
    await handlers.show_commit({ hash }),
    await handlers.search_code({ query: "topsecret" }),
  ])
    assert.doesNotMatch(output, /topsecret/);
  assert.match(await handlers.recent_commits({ days: 1 }), /First/);

  const sent = [];
  const replies = [
    {
      role: "assistant",
      tool_calls: [
        {
          id: "1",
          extra_content: { google: { thought_signature: "s" } },
          function: { name: "read_file", arguments: '{"path":"app.js"}' },
        },
      ],
    },
    {
      role: "assistant",
      tool_calls: [
        { id: "2", function: { name: "constructor", arguments: "{}" } },
      ],
    },
    { role: "assistant", content: "app.js:1 tekshirildi" },
  ];
  const result = await analyse("Kodni tekshir", {
    handlers,
    complete: async (body) => (
      sent.push(structuredClone(body)),
      replies.shift()
    ),
  });
  assert.equal(result, "app.js:1 tekshirildi");
  assert.match(sent[1].messages.at(-1).content, /total = 2/);
  assert.equal(
    sent[1].messages.at(-2).tool_calls[0].extra_content.google
      .thought_signature,
    "s",
  );
  assert.match(sent[2].messages.at(-1).content, /Unknown tool/);
});
