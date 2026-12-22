import { ensureOwner } from "./owner";
import { it, expect, beforeAll, afterAll } from "vitest";
import { randomUUID } from "node:crypto";
import request from "supertest";
import { app } from "./app";
import { db } from "./domain";
import { tick } from "./automation";
import { daily } from "./daily";
import { DateTime } from "luxon";
const base = "/api/v1/",
  api = request(app);
const email = randomUUID() + "@example.invalid",
  password = randomUUID();
let bearer: string, token: string;
const post = (path: string, body: object) =>
  api
    .post(base + path)
    .set("Authorization", bearer)
    .send(body);
const get = (path: string) => api.get(base + path).set("Authorization", bearer);
beforeAll(async () => {
  if (process.env.TEST_DATABASE !== "true" || (await db.user.count()))
    throw Error("Set TEST_DATABASE=true with an empty test database");
  const previousMode = process.env.REGISTRATION_MODE;
  try {
    process.env.REGISTRATION_MODE = "closed";
    await api.post(base + "auth/register").send({ email, password, name: "Test" }).expect(403);
    expect(await db.user.count()).toBe(0);
  } finally {
    if (previousMode === undefined) delete process.env.REGISTRATION_MODE;
    else process.env.REGISTRATION_MODE = previousMode;
  }
  const r = await api
    .post(base + "auth/register")
    .send({ email, password, name: "Test" })
    .expect(201);
  bearer = "Bearer " + r.body.data.accessToken;
  token = r.body.data.refreshToken;
});
afterAll(async () => {
  await db.user.deleteMany({ where: { email } });
  await db.$disconnect();
});
it("protects profile, closes signup and supports login", async () => {
  await api.get(base + "me").expect(401);
  await post("auth/register", { email, password, name: "Second" }).expect(403);
  await post("auth/login", { email, password }).expect(200);
  expect((await get("me")).body.data.passwordHash).toBeUndefined();
});
it("never replaces the owner or resets their password on restart", async () => {
  await ensureOwner(email, randomUUID());
  await expect(ensureOwner("other@example.invalid", randomUUID())).rejects.toThrow("Owner mismatch");
  await post("auth/login", { email, password }).expect(200);
  expect(await db.user.count()).toBe(1);
});
it("scopes records to owner", async () => {
  const other = await db.user.create({
    data: {
      name: "Other",
      email: randomUUID() + "@example.invalid",
      passwordHash: "disabled",
    },
  });
  try {
    const note = await db.recordItem.create({
      data: { kind: "notes", userId: other.id, data: { title: "Other" } },
    });
    await get("records/notes/" + note.id).expect(404);
    expect((await get("records/notes")).body.data).toEqual([]);
  } finally {
    await db.user.delete({ where: { id: other.id } });
  }
});
it("lets the director delegate office work and review the results", async () => {
  const runner = randomUUID();
  const agents = ["director", "claude", "antigravity", "gemini"];
  const claim = async (busy: string[] = [], idle = agents) =>
    (await post("office/claim", { runner, agents, idle, busy }).expect(200)).body
      .data;
  const view = async () => (await get("office").expect(200)).body.data;
  const find = async (key: string) =>
    (await view()).tasks.find((i: { id: string }) => i.id === key);
  expect(await view()).toEqual({ runner: false, agents: [], tasks: [] });

  const root = (await post("office", { text: "Sahifani yangila" }).expect(200))
    .body.data.id;
  const first = (await claim()).tasks;
  expect(first).toMatchObject([
    { id: root, agent: "director", round: 1, lastRound: false, steps: [] },
  ]);
  // A second runner cannot take over a live office.
  await post("office/claim", {
    runner: randomUUID(),
    agents,
    idle: agents,
    busy: [],
  }).expect(409);
  await post("office/" + root + "/result", {
    ok: true,
    result: "Bo‘ldim",
    tasks: [
      { agent: "gemini", text: "Matn yoz" },
      { agent: "antigravity", text: "Dizayn qil" },
      { agent: "claude", text: "API qil" },
      { agent: "deepseek", text: "Tekshir" },
    ],
  }).expect(200);
  expect((await find(root)).status).toBe("delegated");
  const steps = (await view()).tasks.filter(
    (i: { rootId?: string }) => i.rootId === root,
  );
  const step = (agent: string) =>
    steps.find((i: { agent: string }) => i.agent === agent);
  // File changes wait for the owner. Agents that are not connected fail at once.
  expect(step("antigravity").status).toBe("waiting");
  expect(step("claude").status).toBe("waiting");
  expect(step("deepseek").status).toBe("failed");
  expect((await claim()).tasks).toMatchObject([{ agent: "gemini" }]);
  await post("office/" + step("gemini").id + "/result", {
    ok: true,
    result: "x".repeat(5000),
  }).expect(200);
  expect(await find(step("gemini").id)).toMatchObject({
    status: "done",
    cut: true,
  });
  await post("office/" + step("claude").id + "/approve", {}).expect(200);
  await post("office/" + step("antigravity").id + "/approve", {}).expect(200);
  // Only one agent edits the folder at a time.
  const editing = (await claim()).tasks;
  expect(editing).toHaveLength(1);
  const other = steps.find(
    (i: { id: string; agent: string }) =>
      ["claude", "antigravity"].includes(i.agent) && i.id !== editing[0].id,
  );
  expect((await claim([editing[0].id])).tasks).toEqual([]);
  await post("office/" + other.id + "/cancel", {}).expect(200);
  // The runner restarted and no longer knows about the task.
  const again = (await claim()).tasks;
  expect((await find(editing[0].id)).status).toBe("failed");
  expect(again).toMatchObject([{ id: root, round: 2 }]);
  expect(again[0].steps).toHaveLength(4);
  await post("office/" + root + "/result", {
    ok: true,
    result: "Tayyor",
  }).expect(200);
  expect(await find(root)).toMatchObject({ status: "done", result: "Tayyor" });
  await post("office/" + root + "/result", { ok: true, result: "" }).expect(409);
  const about = (
    await post("office", { text: "Ko‘rib chiq", aboutId: step("gemini").id })
  ).body.data.id;
  expect((await claim()).tasks).toMatchObject([
    { id: about, steps: [{ agent: "gemini", result: "x".repeat(5000) }] },
  ]);
  await post("office/" + about + "/cancel", {}).expect(200);
});
it("keeps office work private to its owner", async () => {
  const other = await db.user.create({
    data: {
      name: "Other",
      email: randomUUID() + "@example.invalid",
      passwordHash: "disabled",
    },
  });
  try {
    const foreign = await db.recordItem.create({
      data: {
        kind: "office",
        userId: other.id,
        data: { agent: "gemini", text: "Other", status: "waiting", round: 1 },
      },
    });
    for (const action of ["approve", "cancel"])
      await post("office/" + foreign.id + "/" + action, {}).expect(404);
    await post("office/" + foreign.id + "/result", {
      ok: true,
      result: "",
    }).expect(404);
  } finally {
    await db.user.delete({ where: { id: other.id } });
  }
  await post("office", { text: "Salom", agent: "unknown" }).expect(400);
  expect((await get("records/office")).status).toBe(404);
});
it("reports exact amounts, filters and rolls back invalid CSV", async () => {
  const accountId = (
    await post("records/accounts", {
      title: "Demo",
      currency: "USD",
      type: "cash",
    }).expect(200)
  ).body.data.id;
  const tx = {
    accountId,
    title: "Lunch",
    type: "expense",
    amount: "1.23",
    currency: "USD",
    date: "2025-01-01",
  };
  await post("records/transactions", tx).expect(200);
  await post("records/transactions", { ...tx, currency: "UZS" }).expect(422);
  const csv = (await get("transactions.csv")).text;
  await post("import", {
    csv: csv + "bad,0,USD," + accountId + ",,,expense,2025-01-01\n",
  }).expect(400);
  await post("import", { csv }).expect(200);
  expect(
    (await get("records/transactions?from=2025-01-01&q=lunch")).body.data
      .length,
  ).toBe(2);
  await post("records/budgets", {
    title: "Budget",
    month: "2025-01",
    currency: "USD",
    amount: "5",
  }).expect(200);
  const report = (await get("reports?date=2025-01-01")).body.data;
  expect(report.totals[1].net).toBe("-2.46");
  expect(report.balances[0].balance).toBe("-2.46");
  expect(report.budgets[0].remaining).toBe("2.54");
});
it("confirms once and rejects dependency cycles", async () => {
  const chat = (await post("agent", { text: "goal week Study" })).body.data;
  expect((await get("records/goals")).body.data).toHaveLength(0);
  const path = "agent/" + chat.id + "/confirm";
  const goal = (await post(path, {}).expect(200)).body.data;
  await post(path, {}).expect(409);
  await api
    .put(base + "records/goals/" + goal.id)
    .set("Authorization", bearer)
    .send({ ...goal.data, dependencies: [goal.id] })
    .expect(409);
});
it("merges overlaps and processes one reminder once", async () => {
  const start = "2025-02-01T04:00:00Z",
    end = "2025-02-01T05:00:00Z";
  await post("records/events", {
    title: "A",
    start,
    end,
    reminder: start,
    repeat: "week",
  }).expect(200);
  await post("records/tasks", { title: "B", start, end }).expect(200);
  const s = (await get("schedule?date=2025-02-01")).body.data;
  expect(s.availableMinutes).toBe(1380);
  expect(s.conflicts).toHaveLength(1);
  await tick(new Date(start));
  await tick(new Date(start));
  await tick(new Date(end));
  expect((await get("records/notifications")).body.data).toHaveLength(1);
});
it("writes one scheduled report each evening and catches up", async () => {
  await db.recordItem.deleteMany({
    where: { kind: { in: ["dailyReports", "notifications"] } },
  });
  const reports = async () => (await get("records/dailyReports")).body.data;
  const base = DateTime.now().setZone("Asia/Tashkent").plus({ days: 3 });
  const at = (hour: number, minute = 0) =>
    base.startOf("day").set({ hour, minute }).toJSDate();
  await post("daily-report", {}).expect(200);
  expect(await reports()).toHaveLength(1);
  expect((await reports())[0].data).toMatchObject({
    scheduled: false,
    source: "local",
  });
  // 19:59 only catches up on the evening before.
  await daily(at(19, 59));
  await daily(at(19, 59));
  expect(await reports()).toHaveLength(2);
  await daily(at(20));
  await Promise.all([daily(at(20, 1)), daily(at(20, 1))]);
  const dates = (await reports())
    .filter((r: { data: { scheduled: boolean } }) => r.data.scheduled)
    .map((r: { data: { date: string } }) => r.data.date);
  expect(dates.sort()).toEqual([
    base.minus({ days: 1 }).toISODate(),
    base.toISODate(),
  ]);
  const notices = (await get("records/notifications")).body.data;
  expect(notices).toHaveLength(2);
  expect(notices[0].data.title).toBe("Kunlik hisobot tayyor");
  await db.recordItem.deleteMany({
    where: { kind: { in: ["dailyReports", "notifications"] } },
  });
});
it("accepts push subscriptions from browser services only", async () => {
  const keys = { p256dh: "a".repeat(87), auth: "b".repeat(22) };
  for (const endpoint of [
    "https://example.com/x",
    "http://fcm.googleapis.com/x",
    "https://127.0.0.1/x",
    "https://push.apple.com.example.com/x",
  ])
    await post("push", { endpoint, keys }).expect(400);
  const endpoint = "https://web.push.apple.com/abc";
  await post("push", { endpoint, keys }).expect(200);
  await post("push", { endpoint, keys }).expect(200);
  const view = (await get("push").expect(200)).body.data;
  expect(view.devices).toBe(1);
  expect(Buffer.from(view.key, "base64url")).toHaveLength(65);
  await post("push/remove", { endpoint }).expect(200);
  expect((await get("push")).body.data.devices).toBe(0);
});
it("summarises startups for the Traction agent", async () => {
  const projectId = (
    await post("records/projects", { title: "Startap" }).expect(200)
  ).body.data.id;
  for (const deadline of [undefined, "2025-01-01T00:00:00Z"])
    await post("records/tasks", { title: "Ish", projectId, deadline }).expect(
      200,
    );
  await post("records/customers", {
    title: "Mijoz",
    projectId,
    stage: "Lead",
  }).expect(200);
  const list = (await get("startups").expect(200)).body.data;
  expect(
    list.find((s: { title: string }) => s.title === "Startap"),
  ).toMatchObject({
    openTasks: 2,
    overdueTasks: ["Ish"],
    customers: { Lead: 1 },
  });
});
it("revokes a rotated family on replay", async () => {
  const r = await post("auth/refresh", { refreshToken: token }).expect(200);
  await get("me").expect(401);
  bearer = "Bearer " + r.body.data.accessToken;
  await get("me").expect(200);
  await post("auth/refresh", { refreshToken: token }).expect(401);
  await get("me").expect(401);
});

it("processes subscriptions and scheduled reports without duplicate charges", async () => {
  const login = await api
    .post(base + "auth/login")
    .send({ email, password })
    .expect(200);
  bearer = "Bearer " + login.body.data.accessToken;
  const accountId = (await get("records/accounts")).body.data[0].id;
  const recurring = {
    title: "Demo",
    next: "2025-01-02T10:00:00Z",
    repeat: "month",
  };
  await post("records/subscriptions", {
    ...recurring,
    accountId,
    amount: "2",
    currency: "USD",
  }).expect(200);
  await post("records/jobs", { ...recurring, type: "monthly" }).expect(200);
  await Promise.all([
    tick(new Date(recurring.next)),
    tick(new Date(recurring.next)),
  ]);
  const list = (await get("records/transactions?from=2025-01-02")).body.data;
  expect(list).toHaveLength(1);
  expect(
    (await get("records/notifications")).body.data.some(
      (n: { data: { result: { totals?: unknown } } }) => n.data.result.totals,
    ),
  ).toBe(true);
  await api
    .delete(base + "records/accounts/" + accountId)
    .set("Authorization", bearer)
    .expect(409);
});
it("links projects and education and restricts deletion", async () => {
  const projectId = (
    await post("records/projects", { title: "Demo" }).expect(200)
  ).body.data.id;
  await post("records/customers", {
    title: "Sample",
    stage: "lead",
    projectId,
  }).expect(200);
  expect(
    (await get("reports?projectId=" + projectId)).body.data.metrics.customers,
  ).toBe(1);
  const subjectId = (
    await post("records/subjects", { title: "Math" }).expect(200)
  ).body.data.id;
  await post("records/homework", { title: "Exercise", subjectId }).expect(200);
  await api
    .delete(base + "records/subjects/" + subjectId)
    .set("Authorization", bearer)
    .expect(409);
});
it("previews Uzbek expenses and commits only once", async () => {
  const ask = async (text: string) =>
    (await post("agent", { text }).expect(200)).body.data;
  const text = "Transportga 25,5 ming so‘m ketdi.";
  expect((await ask(text)).data.action.help).toBeTruthy();
  const account = { title: "Naqd", currency: "UZS", type: "cash" };
  await post("records/accounts", account).expect(200);
  const spoken = await ask("Transportga yigirma besh ming so‘m ketdi");
  expect(spoken.data.action.input.amount).toBe("25000");
  const chat = await ask(text);
  expect(chat.data.action.input).toMatchObject({
    amount: "25500",
    title: "Transport",
    type: "expense",
  });
  const path = "agent/" + chat.id + "/confirm";
  const results = await Promise.all([post(path, {}), post(path, {})]);
  expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
  await post("records/accounts", { ...account, title: "Uy" }).expect(200);
  expect((await ask(text)).data.action.kind).toBeUndefined();
});
it("previews and confirms a local event, then warns of overlap", async () => {
  const ask = async (text: string) =>
    (await post("agent", { text }).expect(200)).body.data;
  const text = "Ertaga soat 15:00 da uchrashuv";
  const event = await ask(text);
  expect(event.data.action.input.start).toContain("T10:00:00");
  await post("agent/" + event.id + "/confirm", {}).expect(200);
  expect((await ask(text)).data.action.conflict).toBe(true);
  const plan = await ask("Ertangi rejam");
  expect(plan.data.action.reply).toContain("15:00 uchrashuv");
  await post("agent/" + plan.id + "/confirm", {}).expect(409);
});
it("handles Uzbek reports and rejects unclear or invalid commands", async () => {
  const action = async (text: string) =>
    (await post("agent", { text }).expect(200)).body.data.data.action;
  expect((await action("Bu oy qancha pul sarfladim?")).report).toBeTruthy();
  expect((await action("Vazifa: Kitob o‘qish")).input.title).toBe(
    "Kitob o‘qish",
  );
  expect((await action("Yangi loyiha Atlas")).kind).toBe("projects");
  for (const text of [
    "Ertaga soat 25:15 da test",
    "100 oldim",
    "Ha",
    "Bugun 50 ming sarflamadim",
  ])
    expect((await action(text)).help).toBeTruthy();
});
it("deduplicates mobile retries, rejects key conflicts and undoes once", async () => {
  const key = randomUUID();
  const call = (text: string) =>
    post("agent", { text }).set("Idempotency-Key", key);
  const [a, b] = await Promise.all([call("Qayd: Sinov"), call("Qayd: Sinov")]);
  expect(a.body.data.id).toBe(b.body.data.id);
  await call("Vazifa: Boshqa").expect(409);
  const path = "agent/" + a.body.data.id;
  const result = (await post(path + "/confirm", {}).expect(200)).body.data;
  await post(path + "/undo", { recordId: randomUUID() }).expect(409);
  await post(path + "/undo", { recordId: result.id }).expect(200);
  await get("records/notes/" + result.id).expect(404);
  await post(path + "/undo", { recordId: result.id }).expect(409);
  await post(path + "/confirm", {}).expect(409);
});
it("protects edited projects and summarizes project work", async () => {
  const chat = (await post("agent", { text: "Yangi loyiha Sinov" })).body.data;
  const path = "agent/" + chat.id;
  const project = (await post(path + "/confirm", {})).body.data;
  await api
    .put(base + "records/projects/" + project.id)
    .set("Authorization", bearer)
    .send({ title: "Yangilangan" })
    .expect(200);
  await post(path + "/undo", { recordId: project.id }).expect(409);
  await post("records/tasks", { title: "Demo", projectId: project.id }).expect(
    200,
  );
  const answer = (await post("agent", { text: "Startaplarimni ko‘rsat" })).body
    .data;
  expect(answer.data.action.projects).toContainEqual(
    expect.objectContaining({ id: project.id, open: 1 }),
  );
});
it("isolates documents, metadata, archive and downloads", async () => {
  const base64 = Buffer.from("%PDF-1.4\n% synthetic sample\n%%EOF").toString(
    "base64",
  );
  const body = {
    title: "Example",
    category: "Test",
    mime: "application/pdf",
    base64,
  };
  await api
    .post(base + "documents")
    .send(body)
    .expect(401);
  await post("documents", { ...body, title: "../path" }).expect(400);
  await post("documents", { ...body, mime: "image/png" }).expect(400);
  const item = (await post("documents", body).expect(200)).body.data;
  const path = "documents/" + item.id;
  expect(item.base64).toBeUndefined();
  expect((await get(path)).body.data.base64).toBe(base64);
  expect((await get("documents")).body.data[0].content).toBeUndefined();
  await api
    .put(base + path)
    .set("Authorization", bearer)
    .send({
      title: "Archived",
      category: "Demo",
      archived: true,
      tags: ["test"],
    })
    .expect(200);
  expect((await get("export")).body.data.documents[0].archived).toBe(true);
  await api
    .delete(base + path)
    .set("Authorization", bearer)
    .expect(200);
  await get(path).expect(404);
});
it("hides files owned by another user", async () => {
  const owner = await db.user.create({
    data: {
      email: randomUUID() + "@example.invalid",
      passwordHash: "disabled",
      name: "Other",
    },
  });
  try {
    const d = await db.document.create({
      data: {
        userId: owner.id,
        title: "Other",
        category: "Demo",
        content: Buffer.from("sample"),
        size: 6,
        mime: "application/pdf",
      },
    });
    const path = "documents/" + d.id;
    await get(path).expect(404);
    await api
      .delete(base + path)
      .set("Authorization", bearer)
      .expect(404);
    await api
      .put(base + path)
      .set("Authorization", bearer)
      .send({ title: "Demo", category: "Test" })
      .expect(404);
    expect((await get("documents")).body.data).toEqual([]);
  } finally {
    await db.user.delete({ where: { id: owner.id } });
  }
});
it("looks up only explicitly approved preferences without copying the value to chat", async () => {
  const ask = async () =>
    (await post("agent", { text: "Xotira: Rang" })).body.data.data.action;
  const record = (
    await post("records/preferences", { title: "Rang", value: "Sariq" })
  ).body.data;
  expect((await ask()).memoryId).toBeUndefined();
  await api
    .put(base + "records/preferences/" + record.id)
    .set("Authorization", bearer)
    .send({ ...record.data, approved: true })
    .expect(200);
  const reply = await ask();
  expect(reply.memoryId).toBe(record.id);
  expect(JSON.stringify(reply)).not.toContain("Sariq");
});
it("keeps disabled jobs out of the queue and supports quarterly goals", async () => {
  const paused = await post("records/jobs", {
    title: "Paused",
    next: "2025-01-01T10:00:00Z",
    type: "weekly",
    repeat: "week",
    enabled: false,
  }).expect(200);
  expect(paused.body.data.due).toBeNull();
  await post("records/goals", { title: "Spring", period: "quarter" }).expect(
    200,
  );
  const proposal = await post("agent", {
    text: "Nexora, haftalik maqsad: Sinov",
  }).expect(200);
  expect(proposal.body.data.data.action.input.period).toBe("week");
});

it("isolates health entries and validates measurements on every write", async () => {
  const meal = {
    date: "2026-05-08",
    items: [
      { id: "egg", unit: "piece", qty: 2 },
      { id: "bread", unit: "g" },
      { id: "run", unit: "minute", qty: 30 },
    ],
  };
  const res = await post("records/health", meal).expect(200);
  expect(res.body.data.data).toEqual(meal);
  expect(
    (await get("records/health?from=2026-05-08&to=2026-05-08")).body.data
      .length,
  ).toBe(1);
  expect((await get("records/health?from=2026-05-09")).body.data).toHaveLength(
    0,
  );
  for (const items of [
    [],
    [{ id: "egg", unit: "minute", qty: 1 }],
    [{ id: "apple", unit: "piece", qty: -1 }],
    [{ id: "water", unit: "ml", qty: 100, calories: 999 }],
    [{ id: "missing", unit: "g", qty: 1 }],
  ]) {
    await post("records/health", { ...meal, items }).expect(400);
  }
  const other = await db.user.create({
    data: {
      name: "Health fixture",
      email: randomUUID() + "@example.invalid",
      passwordHash: "disabled",
    },
  });
  try {
    const hidden = await db.recordItem.create({
      data: { kind: "health", userId: other.id, data: meal },
    });
    const url = base + "records/health/" + hidden.id;
    await get("records/health/" + hidden.id).expect(404);
    await api.put(url).set("Authorization", bearer).send(meal).expect(404);
    await api.delete(url).set("Authorization", bearer).expect(404);
    expect((await get("records/health")).body.data).toHaveLength(1);
  } finally {
    await db.user.delete({ where: { id: other.id } });
  }
  const edited = await api
    .put(base + "records/health/" + res.body.data.id)
    .set("Authorization", bearer)
    .send({ ...meal, items: [{ id: "plov", unit: "g", qty: 250 }] })
    .expect(200);
  expect(edited.body.data.data.items[0].qty).toBe(250);
});
it("keeps one optional private health profile per owner", async () => {
  await post("records/healthProfile", { age: 0 }).expect(400);
  await post("records/healthProfile", {}).expect(400);
  const result = await Promise.all([
    post("records/healthProfile", { heightCm: 158 }),
    post("records/healthProfile", { heightCm: 159 }),
  ]);
  expect(result.map((r) => r.status).sort()).toEqual([200, 409]);
  expect((await get("records/healthProfile")).body.data).toHaveLength(1);
});
it("exports records and cascades confirmed account deletion", async () => {
  await post("records/journal", {
    title: "Example",
    date: "2025-02-01",
  }).expect(200);
  const out = (await get("export")).body.data;
  expect(out.records.length).toBeGreaterThan(0);
  expect(out.profile.passwordHash).toBeUndefined();
  await api
    .delete(base + "me")
    .set("Authorization", bearer)
    .send({})
    .expect(400);
  await api
    .delete(base + "me")
    .set("Authorization", bearer)
    .send({ confirm: "DELETE" })
    .expect(200);
  expect(await db.recordItem.count({ where: { userId: out.profile.id } })).toBe(
    0,
  );
  await get("me").expect(401);
});
