import type { Request } from "express";
import type { Prisma, RecordItem } from "@prisma/client";
import { z } from "zod";
import {
  id,
  officeSend,
  officeClaim,
  officeResult,
  officeTask,
} from "../../packages/shared";
import { agents } from "../../packages/shared/agents";
import { Tx, audit, check } from "./domain";

type Task = z.output<typeof officeTask>;
const kind = "office";
const maxRounds = 3;
const leaseMs = 20_000;
const previewLength = 1500;
const open = ["waiting", "queued", "running", "delegated"];
const editors = new Set(agents.filter((a) => a.edits).map((a) => a.id));

// The server never calls an agent. office.mjs on the owner's computer claims work.
const runners = new Map<
  string,
  { runner: string; seen: number; agents: string[] }
>();
export function online(userId: string) {
  const entry = runners.get(userId);
  return entry && Date.now() - entry.seen < leaseMs ? entry : undefined;
}

const read = (r: RecordItem) => r.data as unknown as Task;
const list = (t: Tx, userId: string) =>
  t.recordItem.findMany({
    where: { userId, kind },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 200,
  });
const active = (t: Tx, userId: string) =>
  t.recordItem.findMany({
    where: {
      userId,
      kind,
      OR: open.map((status) => ({
        data: { path: ["status"], equals: status },
      })),
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
const create = (t: Tx, userId: string, task: z.input<typeof officeTask>) =>
  t.recordItem.create({
    data: {
      userId,
      kind,
      data: officeTask.parse(task) as Prisma.InputJsonValue,
    },
  });
async function change(t: Tx, row: RecordItem, patch: Partial<Task>) {
  const data = { ...read(row), ...patch };
  row.data = data as Prisma.JsonObject;
  return t.recordItem.update({
    where: { id: row.id, userId: row.userId },
    data: { data: data as Prisma.InputJsonValue },
  });
}
async function find(t: Tx, userId: string, req: Request) {
  const row = await t.recordItem.findFirst({
    where: { userId, kind, id: id.parse(req.params.id) },
  });
  check(row, 404, "Missing record");
  return row;
}
const children = (t: Tx, userId: string, rootId: string) =>
  t.recordItem.findMany({
    where: { userId, kind, data: { path: ["rootId"], equals: rootId } },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });

/** What the director reads: the task it was asked about, then its own delegated work. */
async function context(t: Tx, userId: string, root: RecordItem) {
  const { aboutId } = read(root);
  const about = aboutId
    ? await t.recordItem.findMany({ where: { userId, kind, id: aboutId } })
    : [];
  return [...about, ...(await children(t, userId, root.id))];
}

/** Hands the results back to the director once every delegated task has ended. */
async function settle(t: Tx, userId: string, rootId?: string) {
  if (!rootId) return;
  const root = await t.recordItem.findFirst({
    where: { userId, kind, id: rootId },
  });
  if (!root || read(root).status !== "delegated") return;
  const steps = await children(t, userId, rootId);
  if (steps.some((r) => open.includes(read(r).status))) return;
  await change(t, root, { status: "queued", round: read(root).round + 1 });
}

export async function officeView(t: Tx, userId: string) {
  const entry = online(userId);
  return {
    runner: !!entry,
    agents: entry?.agents ?? [],
    tasks: (await list(t, userId)).map((r) => {
      const task = read(r);
      return {
        ...task,
        result: task.result?.slice(0, previewLength),
        cut: (task.result?.length ?? 0) > previewLength,
        id: r.id,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
      };
    }),
  };
}

export async function officeCreate(t: Tx, userId: string, req: Request) {
  const { text, agent, aboutId } = officeSend.parse(req.body);
  if (aboutId)
    check(
      agent === "director" &&
        (await t.recordItem.findFirst({
          where: { userId, kind, id: aboutId },
        })),
      404,
      "Missing record",
    );
  const row = await create(t, userId, {
    text,
    agent,
    aboutId,
    status: "queued",
  });
  await audit(t, userId, "office.create", row.id);
  return row;
}

export async function officeApprove(t: Tx, userId: string, req: Request) {
  const row = await find(t, userId, req);
  check(read(row).status === "waiting", 409, "Task is not waiting");
  await audit(t, userId, "office.approve", row.id);
  return change(t, row, { status: "queued" });
}

export async function officeCancel(t: Tx, userId: string, req: Request) {
  const row = await find(t, userId, req);
  check(open.includes(read(row).status), 409, "Task already ended");
  const result = await change(t, row, { status: "cancelled" });
  for (const step of await children(t, userId, row.id))
    if (open.includes(read(step).status))
      await change(t, step, { status: "cancelled" });
  await settle(t, userId, read(row).rootId);
  await audit(t, userId, "office.cancel", row.id);
  return result;
}

export async function officeNext(t: Tx, userId: string, req: Request) {
  const claim = officeClaim.parse(req.body);
  const current = online(userId);
  check(
    !current || current.runner === claim.runner,
    409,
    "Another office runner is connected",
  );
  runners.set(userId, {
    runner: claim.runner,
    seen: Date.now(),
    agents: claim.agents,
  });
  for (const row of await active(t, userId)) {
    const task = read(row);
    if (task.status !== "running" || claim.busy.includes(row.id)) continue;
    await change(t, row, {
      status: "failed",
      result: "Kompyuterdagi ofis dasturi ish tugamasdan to‘xtadi.",
    });
    await settle(t, userId, task.rootId);
  }
  const rows = await active(t, userId);
  const running = rows.filter((r) => read(r).status === "running");
  const idle = new Set(claim.idle.filter((a) => claim.agents.includes(a)));
  // Two agents editing one folder at the same time would overwrite each other.
  let editing = running.some((r) => editors.has(read(r).agent));
  const tasks = [];
  for (const row of rows) {
    const task = read(row);
    if (task.status !== "queued" || !idle.has(task.agent)) continue;
    if (editors.has(task.agent)) {
      if (editing) continue;
      editing = true;
    }
    idle.delete(task.agent);
    await change(t, row, { status: "running" });
    tasks.push({
      id: row.id,
      agent: task.agent,
      text: task.text,
      round: task.round,
      lastRound: task.round >= maxRounds,
      steps:
        task.agent === "director"
          ? (await context(t, userId, row)).map((r) => {
              const { agent, text, status, result } = read(r);
              return { agent, text, status, result };
            })
          : [],
    });
  }
  const live = new Set(running.map((r) => r.id));
  return { tasks, cancelled: claim.busy.filter((key) => !live.has(key)) };
}

export async function officeFinish(t: Tx, userId: string, req: Request) {
  const row = await find(t, userId, req);
  const { ok, result, tasks } = officeResult.parse(req.body);
  const task = read(row);
  check(task.status === "running", 409, "Task is not running");
  if (
    !ok ||
    task.agent !== "director" ||
    !tasks.length ||
    task.round >= maxRounds
  ) {
    await change(t, row, { status: ok ? "done" : "failed", result });
    await settle(t, userId, task.rootId);
    return true;
  }
  await change(t, row, { status: "delegated", result });
  const connected = online(userId)?.agents ?? [];
  for (const step of tasks) {
    const reachable = connected.includes(step.agent);
    await create(t, userId, {
      ...step,
      rootId: row.id,
      status: !reachable
        ? "failed"
        : editors.has(step.agent)
          ? "waiting"
          : "queued",
      result: reachable ? undefined : "Bu agent hali ulanmagan.",
    });
  }
  await settle(t, userId, row.id);
  return true;
}
