import "dotenv/config";
import { PrismaClient, Prisma, RecordItem } from "@prisma/client";
import { DateTime } from "luxon";
import { Kind, schemas, kinds } from "../../packages/shared";
export const db = new PrismaClient();
export type Tx = Prisma.TransactionClient;
export class Fault extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export function check(
  test: unknown,
  status = 422,
  msg = "Invalid relationship or schedule",
): asserts test {
  if (!test) throw new Fault(status, msg);
}
export const lock = async (t: Tx, u: string) => {
  await t.$queryRaw`SELECT id FROM "User" WHERE id=${u}::uuid FOR UPDATE`;
};
export const audit = (
  t: Tx,
  userId: string,
  action: string,
  target: string,
  progress?: number,
) => t.audit.create({ data: { userId, action, target, progress } });
export const rows = (t: Tx, userId: string) =>
  t.recordItem.findMany({
    where: { userId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
export type Data = Partial<
  Record<
    | "title"
    | "next"
    | "reminder"
    | "deadline"
    | "start"
    | "end"
    | "projectId"
    | "categoryId"
    | "accountId"
    | "currency"
    | "amount"
    | "type"
    | "date"
    | "month"
    | "saved"
    | "parentId"
    | "goalId"
    | "subjectId"
    | "customerId"
    | "roadmapId",
    string
  >
> & {
  repeat?: "day" | "week" | "month" | "year";
  dependencies?: string[];
  enabled?: boolean;
  done?: boolean;
  progress?: number;
};
export const data = (r: RecordItem) => r.data as Data;
const refs = {
  accountId: "accounts",
  projectId: "projects",
  goalId: "goals",
  categoryId: "categories",
  parentId: "tasks",
  subjectId: "subjects",
  customerId: "customers",
  roadmapId: "roadmaps",
};
function links(d: Data) {
  return [
    ...Object.keys(refs).map((k) => d[k as keyof typeof refs]),
    ...(d.dependencies ?? []),
  ];
}
export function deletable(all: RecordItem[], id: string) {
  check(
    !all.some((r) => links(data(r)).includes(id)),
    409,
    "Record is referenced",
  );
}
export function due(d: Data) {
  if (d.enabled === false) return null;
  const dates = [
    d.next,
    d.reminder,
    d.repeat ? (d.end ?? d.deadline) : undefined,
  ]
    .filter((v): v is string => !!v)
    .map(Date.parse);
  return dates.length ? new Date(Math.min(...dates)) : null;
}
export async function save(
  t: Tx,
  userId: string,
  all: RecordItem[],
  kind: string,
  input: unknown,
  id?: string,
) {
  check(kinds.includes(kind as Kind), 404, "Unknown collection");
  const d: Data = schemas[kind as Kind].parse(input);
  // Owner rows are read under the owning user's transaction lock.
  if (kind === "healthProfile" && !id)
    check(
      !all.some((row) => row.userId === userId && row.kind === kind),
      409,
      "Health profile already exists",
    );
  const byId = new Map(all.map((r) => [r.id, r]));
  if (id) {
    const old = byId.get(id);
    check(old?.kind === kind, 404, "Missing record");
    if (
      ["accounts", "customers", "roadmaps"].includes(kind) &&
      (data(old).currency !== d.currency || data(old).projectId !== d.projectId)
    )
      deletable(all, id);
  }
  for (const [key, type] of Object.entries(refs)) {
    const value = d[key as keyof typeof refs];
    if (!value) continue;
    const ref = byId.get(value);
    check(ref?.kind === type);
    if (key === "accountId") check(data(ref).currency === d.currency);
    if (["customerId", "roadmapId"].includes(key))
      check(data(ref).projectId === d.projectId);
  }
  for (const dep of d.dependencies ?? [])
    check(byId.get(dep)?.kind === "goals");
  const seen = new Set<string>();
  const pending = links(d);
  while (pending.length) {
    const key = pending.pop();
    if (!key || seen.has(key)) continue;
    check(key !== id, 409, "Dependency cycle");
    seen.add(key);
    const r = byId.get(key);
    if (r) pending.push(...links(data(r)));
  }
  check(
    (!d.start && !d.end) ||
      (d.start && d.end && Date.parse(d.start) < Date.parse(d.end)),
  );
  check(!d.repeat || d.next || d.end || d.deadline);
  if (d.reminder && d.repeat)
    check(Date.parse(d.reminder) <= Date.parse((d.end ?? d.deadline)!));
  const fields = { data: d as Prisma.InputJsonValue, due: due(d) };
  const r = id
    ? await t.recordItem.update({ where: { id, userId }, data: fields })
    : await t.recordItem.create({ data: { userId, kind, ...fields } });
  await audit(t, userId, (id ? "update." : "create.") + kind, r.id, d.progress);
  return r;
}
export function minor(s: string) {
  const [n, f = ""] = s.split(".");
  return BigInt(n) * 100n + BigInt(f.padEnd(2, "0"));
}
export function decimal(v: bigint) {
  return (
    (v < 0 ? "-" : "") +
    String((v < 0 ? -v : v) / 100n) +
    "." +
    String((v < 0 ? -v : v) % 100n).padStart(2, "0")
  );
}
export function report(
  all: RecordItem[],
  day: DateTime,
  period: "day" | "week" | "month" | "year",
  projectId?: string,
) {
  const start = day.startOf(period).toISODate()!,
    end = day.endOf(period).toISODate()!;
  const list = all.filter((r) => !projectId || data(r).projectId === projectId);
  const entries = list
    .filter((r) => r.kind === "transactions")
    .map(data)
    .filter((d) => d.date! >= start && d.date! <= end);
  const totals = ["UZS", "USD"].map((currency) => {
    const sum = (type: string) =>
      entries
        .filter((d) => d.currency === currency && d.type === type)
        .reduce((v, d) => v + minor(d.amount!), 0n);
    const income = sum("income"),
      expense = sum("expense");
    return {
      currency,
      income: decimal(income),
      expense: decimal(expense),
      net: decimal(income - expense),
    };
  });
  const goals = list.filter((r) =>
    ["goals", "milestones", "learning"].includes(r.kind),
  );
  const tasks = list.filter((r) => r.kind === "tasks");
  const ledger = list.filter((r) => r.kind === "transactions").map(data);
  const balances = all
    .filter((r) => r.kind === "accounts")
    .map((account) => ({
      accountId: account.id,
      currency: data(account).currency,
      balance: decimal(
        ledger
          .filter((d) => d.accountId === account.id && d.date! <= end)
          .reduce(
            (n, d) => n + (d.type === "income" ? 1n : -1n) * minor(d.amount!),
            0n,
          ),
      ),
    }));
  const budgets = list
    .filter(
      (r) => r.kind === "budgets" && data(r).month === day.toFormat("yyyy-MM"),
    )
    .map((r) => {
      const b = data(r);
      const spent = ledger
        .filter(
          (d) =>
            d.date!.startsWith(b.month!) &&
            d.type === "expense" &&
            d.currency === b.currency &&
            (!b.projectId || b.projectId === d.projectId) &&
            (!b.categoryId || b.categoryId === d.categoryId),
        )
        .reduce((n, d) => n + minor(d.amount!), 0n);
      return {
        budgetId: r.id,
        currency: b.currency,
        spent: decimal(spent),
        remaining: decimal(minor(b.amount!) - spent),
      };
    });
  return {
    start,
    end,
    totals,
    balances,
    budgets,
    metrics: {
      customers: list.filter((r) => r.kind === "customers").length,
      tasks: tasks.length,
      completed: tasks.filter((r) => data(r).done).length,
      goals: goals.length,
      averageProgress: goals.length
        ? goals.reduce((a, r) => a + data(r).progress!, 0) / goals.length
        : 0,
    },
  };
}
export function schedule(all: RecordItem[], day: DateTime) {
  const from = day.startOf("day").toMillis(),
    to = day.plus({ days: 1 }).startOf("day").toMillis();
  const slots = all
    .flatMap((r) => {
      const d = data(r);
      if (!d.start || !d.end) return [];
      let start = DateTime.fromISO(d.start, { zone: day.zone }),
        end = DateTime.fromISO(d.end, { zone: day.zone });
      if (d.repeat && +end <= from) {
        const count = Math.max(
          0,
          Math.floor(day.startOf("day").diff(end, d.repeat).get(d.repeat)),
        );
        start = start.plus({ [d.repeat]: count });
        end = end.plus({ [d.repeat]: count });
        if (+end <= from) {
          start = start.plus({ [d.repeat]: 1 });
          end = end.plus({ [d.repeat]: 1 });
        }
      }
      return +end > from && +start < to
        ? [
            {
              id: r.id,
              title: d.title,
              kind: r.kind,
              start: Math.max(from, +start),
              end: Math.min(to, +end),
            },
          ]
        : [];
    })
    .sort((a, b) => a.start - b.start);
  const free = [],
    conflicts = [];
  let cursor = from;
  for (const [i, s] of slots.entries()) {
    for (const prev of slots.slice(0, i))
      if (prev.end > s.start) conflicts.push([prev.id, s.id]);
    if (cursor < s.start)
      free.push({ start: new Date(cursor), end: new Date(s.start) });
    cursor = Math.max(cursor, s.end);
  }
  if (cursor < to) free.push({ start: new Date(cursor), end: new Date(to) });
  return {
    slots,
    free,
    conflicts,
    availableMinutes: free.reduce((n, f) => n + (+f.end - +f.start) / 60000, 0),
  };
}
