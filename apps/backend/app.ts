import {
  listDocuments,
  uploadDocument,
  editDocument,
  deleteDocument,
  downloadDocument,
} from "./documents";
import {
  officeView,
  officeCreate,
  officeApprove,
  officeCancel,
  officeNext,
  officeFinish,
} from "./office";
import { uzbekWithGemini } from "./uzbek";
import express, { ErrorRequestHandler, Request } from "express";
import helmet from "helmet";
import cors from "cors";
import swagger from "swagger-ui-express";
import { readFileSync } from "node:fs";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { DateTime } from "luxon";
import { parse } from "csv-parse/sync";
import { stringify } from "csv-stringify/sync";
import {
  id,
  profile,
  date,
  period,
  readable,
  message,
  schemas,
  Kind,
  kinds,
} from "../../packages/shared";
import { auth, limiter } from "./auth";
import { makeReport } from "./daily";
import { notify, pushAdd, pushRemove, pushView } from "./push";
import { startups } from "./startups";
import {
  db,
  Tx,
  rows,
  check,
  Fault,
  save,
  lock,
  audit,
  report,
  schedule,
  deletable,
  data,
} from "./domain";
export const app = express(),
  api = express.Router();
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: { imgSrc: ["'self'", "data:", "blob:"] },
    },
  }),
  cors({ origin: (process.env.CORS_ORIGINS ?? "").split(",").filter(Boolean) }),
);
app.use("/api/v1", api);
api.use((_, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
api.get("/health", (_, res) => {
  res.json({ data: "ok" });
});
api.get("/ready", async (_, res) => {
  try {
    await db.user.findFirst({ select: { id: true } });
    res.json({ data: "ready" });
  } catch {
    throw new Fault(503, "Database unavailable");
  }
});
const spec = JSON.parse(readFileSync("docs/openapi.yaml", "utf8"));
api.get("/openapi.json", (_, res) => {
  res.json(spec);
});
api.use("/docs", swagger.serve, swagger.setup(spec));
const normalBody = express.json({ limit: "256kb" });
api.use(
  limiter(180),
  (req, res, next) =>
    req.method === "POST" && /^\/documents\/?$/i.test(req.path)
      ? next()
      : normalBody(req, res, next),
  auth,
);
api.post(
  "/documents",
  limiter(12),
  express.json({ limit: "7mb", inflate: false }),
);
const paging = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  page: z.coerce.number().int().positive().max(100000).default(1),
  q: z.string().max(100).optional(),
  projectId: id.optional(),
  accountId: id.optional(),
  categoryId: id.optional(),
  from: date.optional(),
  to: date.optional(),
});
const page = (req: Request) => {
  const { page, limit } = paging.parse(req.query);
  return { skip: (page - 1) * limit, take: limit };
};
const publicUser = {
  id: true,
  name: true,
  email: true,
  language: true,
  timezone: true,
  currency: true,
};
type Handler = (t: Tx, u: string, req: Request) => Promise<unknown>;
function route(
  method: "get" | "post" | "put" | "delete",
  path: string,
  handler: Handler,
) {
  api[method](path, async (req, res) => {
    const u: string = res.locals.uid;
    const result = await db.$transaction(
      async (t) => {
        await lock(t, u);
        check(
          await t.session.findFirst({
            where: {
              userId: u,
              id: res.locals.sid,
              revoked: false,
              expires: { gt: new Date() },
            },
          }),
          401,
          "Session expired",
        );
        return handler(t, u, req);
      },
      { timeout: 20000 },
    );
    res.json({ data: result });
  });
}
route("get", "/documents", listDocuments);
route("post", "/documents", uploadDocument);
route("get", "/documents/:id", downloadDocument);
route("put", "/documents/:id", editDocument);
route("delete", "/documents/:id", deleteDocument);
route("get", "/office", officeView);
route("post", "/office", officeCreate);
route("post", "/office/claim", officeNext);
route("post", "/office/:id/approve", officeApprove);
route("post", "/office/:id/cancel", officeCancel);
route("post", "/office/:id/result", officeFinish);
route("get", "/startups", async (t, u) =>
  startups(await rows(t, u), await localDay(t, u, undefined)),
);
route("get", "/push", pushView);
route("post", "/push", pushAdd);
route("post", "/push/remove", pushRemove);
// These two wait for outside services, so they must not hold the user lock.
api.post("/push/test", limiter(6), async (_, res) => {
  const sent = await notify(res.locals.uid, {
    title: "NEXORA",
    body: "Bildirishnomalar ishlayapti. Hisobot har kuni 20:00 da keladi.",
    url: "/reports",
  });
  res.json({ data: { sent } });
});
api.post("/daily-report", limiter(6), async (_, res) => {
  const u: string = res.locals.uid;
  res.json({ data: await makeReport(u, await localDay(db, u, undefined), false) });
});
route("get", "/me", (t, id) =>
  t.user.findUniqueOrThrow({ where: { id }, select: publicUser }),
);
route("put", "/me", async (t, id, r) => {
  await audit(t, id, "profile", id);
  return t.user.update({
    where: { id },
    data: profile.parse(r.body),
    select: publicUser,
  });
});
route("get", "/export", async (t, userId) => ({
  profile: await t.user.findUnique({
    where: { id: userId },
    select: publicUser,
  }),
  documents: await listDocuments(t, userId),
  records: await rows(t, userId),
  history: await t.audit.findMany({ where: { userId } }),
}));
route("delete", "/me", async (t, id, r) => {
  check(r.body?.confirm === "DELETE", 400, "Confirmation required");
  await t.user.delete({ where: { id } });
  return true;
});
route("get", "/activity", (t, userId, r) =>
  t.audit.findMany({
    where: { userId, target: id.optional().parse(r.query.target) },
    orderBy: { createdAt: "desc" },
    ...page(r),
  }),
);
route("get", "/records/:kind", async (t, userId, r) => {
  const kind = String(r.params.kind);
  check(readable.includes(kind), 404, "Unknown collection");
  const { q, projectId, accountId, categoryId, from, to } = paging.parse(
    r.query,
  );
  const where: Prisma.RecordItemWhereInput = {
    userId,
    kind,
    AND: Object.entries({ projectId, accountId, categoryId })
      .filter(([, v]) => v)
      .map(([k, v]) => ({ data: { path: [k], equals: v } })),
  };
  if (from || to)
    where.AND = [
      ...(where.AND as Prisma.RecordItemWhereInput[]),
      { data: { path: ["date"], gte: from, lte: to } },
    ];
  if (q) {
    const matches = await t.$queryRaw<
      { id: string }[]
    >`SELECT id FROM "RecordItem" WHERE "userId"=${userId}::uuid AND kind=${kind} AND strpos(lower(data::text),lower(${q}))>0`;
    where.id = { in: matches.map((m) => m.id) };
  }
  return t.recordItem.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    ...page(r),
  });
});
route("post", "/records/:kind", async (t, u, r) =>
  save(t, u, await rows(t, u), String(r.params.kind), r.body),
);
route("put", "/records/:kind/:id", async (t, u, r) =>
  save(
    t,
    u,
    await rows(t, u),
    String(r.params.kind),
    r.body,
    id.parse(r.params.id),
  ),
);
async function find(t: Tx, userId: string, r: Request) {
  const row = await t.recordItem.findFirst({
    where: { userId, kind: String(r.params.kind), id: id.parse(r.params.id) },
  });
  check(row, 404, "Missing record");
  return row;
}
route("get", "/records/:kind/:id", find);
route("delete", "/records/:kind/:id", async (t, u, r) => {
  const row = await find(t, u, r);
  deletable(await rows(t, u), row.id);
  await t.recordItem.delete({ where: { id: row.id, userId: u } });
  await audit(t, u, "delete." + row.kind, row.id);
  return true;
});
async function localDay(t: Tx, id: string, value: unknown) {
  const { timezone: zone } = await t.user.findUniqueOrThrow({ where: { id } });
  return value
    ? DateTime.fromISO(date.parse(value), { zone })
    : DateTime.now().setZone(zone);
}
route("get", "/reports", async (t, u, r) =>
  report(
    await rows(t, u),
    await localDay(t, u, r.query.date),
    period.default("month").parse(r.query.period),
    id.optional().parse(r.query.projectId),
  ),
);
route("get", "/schedule", async (t, u, r) =>
  schedule(await rows(t, u), await localDay(t, u, r.query.date)),
);
const columns = [
  "title",
  "amount",
  "currency",
  "accountId",
  "categoryId",
  "projectId",
  "type",
  "date",
];
api.get("/transactions.csv", async (_, res) => {
  const list = await db.recordItem.findMany({
    where: { userId: res.locals.uid, kind: "transactions" },
  });
  res
    .attachment("transactions.csv")
    .type("text/csv")
    .send(
      stringify(list.map(data), {
        header: true,
        columns,
        escape_formulas: true,
      }),
    );
});
route("post", "/import", async (t, u, r) => {
  const csv = z.strictObject({ csv: z.string().max(200000) }).parse(r.body).csv;
  let list: unknown[];
  try {
    list = parse(csv, {
      columns: (h: string[]) => {
        if (h.join() !== columns.join()) throw Error();
        return h;
      },
      bom: true,
      skip_empty_lines: true,
      cast: (v) => v || undefined,
    });
  } catch {
    throw new Fault(400, "Invalid CSV");
  }
  check(list.length && list.length <= 500, 400, "Expected 1-500 rows");
  const all = await rows(t, u);
  for (const d of list) await save(t, u, all, "transactions", d);
  return { count: list.length };
});
route("post", "/agent", async (t, userId, r) => {
  const { text } = message.parse(r.body);
  const key = id.optional().parse(r.get("Idempotency-Key"));
  if (key) {
    const prior = await t.recordItem.findFirst({
      where: {
        userId,
        kind: "chat",
        data: { path: ["requestKey"], equals: key },
      },
    });
    if (prior) {
      check(
        (prior.data as Prisma.JsonObject).text === text,
        409,
        "Request key reused with different text",
      );
      return prior;
    }
  }
  const [verb, ...args] = text.split(/\s+/);
  const day = await localDay(t, userId, undefined);
  let action: unknown;
  if (verb === "report")
    action = {
      report: report(await rows(t, userId), day, period.parse(args[0])),
    };
  else if (verb === "task")
    action = {
      kind: "tasks",
      input: schemas.tasks.parse({ title: args.join(" ") }),
    };
  else if (verb === "goal")
    action = {
      kind: "goals",
      input: schemas.goals.parse({
        period: args.shift(),
        title: args.join(" "),
      }),
    };
  else if (verb === "progress")
    action = {
      kind: "goals",
      id: id.parse(args[0]),
      progress: z.coerce.number().int().min(0).max(100).parse(args[1]),
    };
  else if (["income", "expense"].includes(verb))
    action = {
      kind: "transactions",
      input: schemas.transactions.parse({
        type: verb,
        amount: args.shift(),
        currency: args.shift(),
        accountId: args.shift(),
        title: args.join(" "),
        date: day.toISODate(),
      }),
    };
  else action = await uzbekWithGemini(text, day, await rows(t, userId));
  return t.recordItem.create({
    data: {
      userId,
      kind: "chat",
      data: {
        text,
        action,
        ...(key ? { requestKey: key } : {}),
      } as Prisma.InputJsonValue,
    },
  });
});
route("post", "/agent/:id/confirm", async (t, u, r) => {
  const all = await rows(t, u);
  const chat = all.find(
    (i) => i.kind === "chat" && i.id === id.parse(r.params.id),
  );
  check(chat, 404, "Unknown command");
  const payload = chat.data as Prisma.JsonObject;
  const a = payload.action as Prisma.JsonObject;
  check(
    !payload.confirmed &&
      typeof a.kind === "string" &&
      kinds.includes(a.kind as Kind),
    409,
    "No pending action",
  );
  const previous = all.find((i) => i.id === a.id);
  const result = await save(
    t,
    u,
    all,
    a.kind,
    a.id ? { ...(previous && data(previous)), progress: a.progress } : a.input,
    a.id as string | undefined,
  );
  await t.recordItem.update({
    where: { id: chat.id, userId: u },
    data: {
      data: {
        ...payload,
        confirmed: result.id,
        confirmedAt: new Date().toISOString(),
        version: result.updatedAt.toISOString(),
      },
    },
  });
  return result;
});
route("post", "/agent/:id/undo", async (t, u, r) => {
  const { recordId } = z.strictObject({ recordId: id }).parse(r.body);
  const chat = await t.recordItem.findFirst({
    where: { userId: u, kind: "chat", id: id.parse(r.params.id) },
  });
  check(chat, 404, "Unknown command");
  const payload = chat.data as Prisma.JsonObject;
  const action = payload.action as Prisma.JsonObject;
  check(
    !action.id &&
      !payload.undone &&
      payload.confirmed === recordId &&
      typeof payload.confirmedAt === "string" &&
      Date.now() - Date.parse(payload.confirmedAt) <= 600000,
    409,
    "Undo unavailable",
  );
  const all = await rows(t, u);
  const row = all.find((i) => i.id === recordId);
  check(
    row &&
      row.kind === action.kind &&
      row.updatedAt.toISOString() === payload.version,
    409,
    "Record changed or missing",
  );
  deletable(all, recordId);
  await t.recordItem.delete({ where: { id: recordId, userId: u } });
  await t.recordItem.update({
    where: { id: chat.id, userId: u },
    data: { data: { ...payload, undone: true } },
  });
  await audit(t, u, "undo." + row.kind, recordId);
  return { undone: true, recordId };
});
if (process.env.SERVE_WEB === "true") {
  const directory = process.cwd() + "/apps/web/dist";
  app.use(express.static(directory, { index: false, redirect: false }));
  app.get(/^(?!\/api(?:\/|$)).*/, (req, res, next) => {
    if (!req.accepts("html") || req.path.includes(".")) return next();
    res
      .set("Cache-Control", "no-cache")
      .sendFile("index.html", { root: directory });
  });
}
app.use(() => {
  throw new Fault(404, "Route not found");
});
const errors: ErrorRequestHandler = (err, _req, res, _next) => {
  void _next;
  const [status, msg] =
    err instanceof Fault
      ? [err.status, err.message]
      : err instanceof z.ZodError
        ? [400, "Invalid " + err.issues.map((i) => i.path.join(".")).join(", ")]
        : err.code === "P2002"
          ? [409, "Already exists"]
          : err.status === 413
            ? [413, "Request too large"]
            : err.status === 400
              ? [400, "Malformed request"]
              : [500, "Internal error"];
  res.status(status).json({ error: { code: "HTTP_" + status, message: msg } });
};
app.use(errors);
