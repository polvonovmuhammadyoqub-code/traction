import { healthItem } from "./health";
import { z } from "zod";
import { agents } from "./agents";
export const id = z.uuid(),
  date = z.iso.date(),
  instant = z.iso.datetime(),
  period = z.enum(["day", "week", "month", "year"]),
  currency = z.enum(["UZS", "USD"]);
export const safe = z
  .string()
  .trim()
  .min(1)
  .max(4000)
  .refine(
    (s) =>
      !/(?:\d[ -]?){13,}|\b(?:pin|cvv|cvc|password|passcode|parol|пароль|пин)\b/i.test(
        s,
      ),
  );
const title = safe.pipe(z.string().max(160)),
  body = safe.optional(),
  projectId = id.optional(),
  subjectId = id.optional();
const money = {
  amount: z
    .string()
    .regex(/^(?:0|[1-9]\d{0,14})(?:\.\d{1,2})?$/)
    .refine((v) => Number(v) > 0),
  currency,
};
const progress = z.int().min(0).max(100).default(0);
const base = { title, body },
  tracked = { ...base, progress, projectId, deadline: date.optional() };
const recurring = { next: instant, repeat: period },
  tx = { title, ...money, accountId: id, categoryId: id.optional(), projectId };
const slot = {
  ...base,
  start: instant,
  end: instant,
  projectId,
  subjectId,
  reminder: instant.optional(),
  repeat: period.optional(),
};
const task = {
  ...base,
  projectId,
  subjectId,
  parentId: id.optional(),
  goalId: id.optional(),
  priority: z.enum(["low", "normal", "high"]).default("normal"),
  done: z.boolean().default(false),
  deadline: instant.optional(),
  reminder: instant.optional(),
  repeat: period.optional(),
  start: instant.optional(),
  end: instant.optional(),
};
const goal = {
  ...tracked,
  period: z.enum(["day", "week", "month", "quarter", "year"]),
  dependencies: z.array(id).max(50).default([]),
};
const obj = z.strictObject;
export const schemas = {
  health: obj({
    date,
    items: z.array(healthItem).max(20),
    note: safe.pipe(z.string().max(600)).optional(),
  }).refine(
    (entry) => entry.items.length > 0 || !!entry.note,
    "Empty health log",
  ),
  healthProfile: obj({
    title: z.literal("Health").default("Health"),
    age: z.int().min(1).max(130).optional(),
    heightCm: z.number().positive().max(300).optional(),
    weightKg: z.number().positive().max(700).optional(),
  }).refine(
    (p) =>
      p.age !== undefined ||
      p.heightCm !== undefined ||
      p.weightKg !== undefined,
    "Empty health profile",
  ),
  accounts: obj({ title, currency, type: z.enum(["wallet", "bank", "cash"]) }),
  categories: obj({ title }),
  transactions: obj({ ...tx, type: z.enum(["income", "expense"]), date }),
  expenses: obj({ ...tx, ...recurring }),
  subscriptions: obj({ ...tx, ...recurring }),
  budgets: obj({
    title,
    ...money,
    month: z.string().regex(/^\d{4}-(0[1-9]|1[012])$/),
    categoryId: id.optional(),
    projectId,
  }),
  savings: obj({
    ...base,
    ...money,
    saved: z.string().regex(/^\d{1,15}(\.\d{1,2})?$/),
    deadline: date.optional(),
  }),
  goals: obj(goal),
  milestones: obj({
    ...tracked,
    goalId: id.optional(),
    roadmapId: id.optional(),
  }),
  tasks: obj(task),
  events: obj(slot),
  reviews: obj({ ...base, date, period: z.enum(["day", "week"]) }),
  projects: obj({
    ...base,
    stage: title.optional(),
    progress,
    stack: title.optional(),
  }),
  roadmaps: obj({ ...tracked, projectId: id }),
  customers: obj({
    ...base,
    projectId: id,
    stage: title,
    company: title.optional(),
    email: safe.pipe(z.email()).optional(),
  }),
  meetings: obj({ ...slot, projectId: id, customerId: id.optional() }),
  permissions: obj({ projectId: id, integration: title, allowed: z.boolean() }),
  subjects: obj(base),
  homework: obj({ ...task, subjectId: id }),
  exams: obj({ ...slot, subjectId: id }),
  courses: obj({ ...tracked, subjectId }),
  competitions: obj({
    ...slot,
    stage: title.optional(),
    category: title.optional(),
  }),
  study: obj({ ...slot, subjectId: id }),
  learning: obj({ ...tracked, subjectId }),
  preferences: obj({
    title,
    value: safe,
    category: title.optional(),
    approved: z.boolean().default(false),
  }),
  notes: obj({
    ...base,
    folder: title.optional(),
    tags: z.array(title).max(20).optional(),
    projectId,
  }),
  ideas: obj(base),
  journal: obj({ ...base, date }),
  jobs: obj({
    enabled: z.boolean().default(true),
    title,
    ...recurring,
    type: z.enum(["morning", "evening", "weekly", "monthly", "deadline"]),
  }),
};
export type Kind = keyof typeof schemas;
export type Input<K extends Kind> = z.input<(typeof schemas)[K]>;
export type Item<K extends Kind> = {
  id: string;
  kind: K;
  data: z.output<(typeof schemas)[K]>;
  createdAt: string;
  updatedAt: string;
};
export type Result<T> =
  { data: T } | { error: { code: string; message: string } };
export const profile = obj({
  name: title,
  language: z.enum(["uz", "ru", "en"]).default("uz"),
  currency: currency.default("UZS"),
  timezone: z
    .string()
    .max(64)
    .refine((v) => {
      try {
        new Intl.DateTimeFormat("en", { timeZone: v });
        return true;
      } catch {
        return false;
      }
    })
    .default("Asia/Tashkent"),
});
export const login = obj({
  email: z
    .email()
    .max(254)
    .refine((v) => !/[0-9]{13,}/.test(v))
    .toLowerCase(),
  password: z
    .string()
    .min(12)
    .max(72)
    .refine((v) => new TextEncoder().encode(v).length <= 72),
});
export const register = login.extend({ name: title });
export const refresh = obj({
  refreshToken: z.string().regex(/^[a-f0-9]{64}$/),
});
export const message = obj({ text: safe });
export const kinds = Object.keys(schemas) as Kind[];
export const readable = [...kinds, "notifications", "chat", "dailyReports"];
export type Tokens = {
  sessionId: string;
  accessToken: string;
  refreshToken: string;
};
export type Profile = z.output<typeof profile> & { id: string; email: string };
export type Report = {
  start: string;
  end: string;
  totals: Array<{
    currency: z.infer<typeof currency>;
    income: string;
    expense: string;
    net: string;
  }>;
  balances: Array<{ accountId: string; currency: string; balance: string }>;
  budgets: Array<{
    budgetId: string;
    currency: string;
    spent: string;
    remaining: string;
  }>;
  metrics: {
    customers: number;
    tasks: number;
    completed: number;
    goals: number;
    averageProgress: number;
  };
};
export type Schedule = {
  slots: Array<{
    title?: string;
    kind?: string;
    id: string;
    start: number;
    end: number;
  }>;
  conflicts: [string, string][];
  free: Array<{ start: string; end: string }>;
  availableMinutes: number;
};

export const fileLimit = 5 * 1024 * 1024;
export const fileMeta = z.strictObject({
  title: z
    .string()
    .trim()
    .min(1)
    .max(140)
    .regex(/^[^\p{Cc}\p{Cf}\\/:*?"<>|]+$/u),
  category: title,
  tags: z.array(title).max(12).default([]),
  archived: z.boolean().default(false),
});
export const upload = fileMeta.extend({
  mime: z.enum(["image/jpeg", "image/png", "application/pdf"]),
  base64: z
    .string()
    .min(4)
    .max(4 * Math.ceil(fileLimit / 3)),
});
export const fileInfo = fileMeta.extend({
  id,
  mime: upload.shape.mime,
  size: z.int().positive(),
  createdAt: instant,
  updatedAt: instant,
});
export type FileInfo = z.output<typeof fileInfo>;

const agentId = z.enum(agents.map((a) => a.id) as [string, ...string[]]);
// Requests to agents may talk about passwords or PINs as features, so this is looser than safe.
const officeText = z.string().trim().min(1).max(4000);
export const officeStatus = z.enum([
  "waiting",
  "queued",
  "running",
  "delegated",
  "done",
  "failed",
  "cancelled",
]);
export const officeSend = obj({
  text: officeText,
  agent: agentId.default("director"),
  /** An earlier task whose result the agent should read. */
  aboutId: id.optional(),
});
export const officeClaim = obj({
  runner: id,
  agents: z.array(agentId).max(agents.length),
  idle: z.array(agentId).max(agents.length),
  busy: z.array(id).max(agents.length),
});
export const officeResult = obj({
  ok: z.boolean(),
  result: z.string().max(20000),
  tasks: z
    .array(obj({ agent: agentId.exclude(["director"]), text: officeText }))
    .max(6)
    .default([]),
});
export const officeTask = obj({
  agent: agentId,
  text: officeText,
  status: officeStatus,
  round: z.int().default(1),
  rootId: id.optional(),
  aboutId: id.optional(),
  daily: date.optional(),
  result: z.string().optional(),
});
export type OfficeTask = z.output<typeof officeTask> & {
  id: string;
  createdAt: string;
  updatedAt: string;
  /** The result was shortened. GET /records/office/{id} has all of it. */
  cut?: boolean;
};
export type Office = { runner: boolean; agents: string[]; tasks: OfficeTask[] };

// The server posts to these addresses, so only the browsers' own push services are accepted.
const pushHosts =
  /^(?:fcm\.googleapis\.com|(?:[a-z0-9-]+\.)*(?:push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com))$/;
export const pushSubscription = z.object({
  endpoint: z
    .url()
    .max(1000)
    .refine((v) => {
      const { protocol, hostname, port } = new URL(v);
      return protocol === "https:" && !port && pushHosts.test(hostname);
    }),
  keys: z.object({
    p256dh: z.string().regex(/^[\w-]{80,100}$/),
    auth: z.string().regex(/^[\w-]{16,32}$/),
  }),
});
export type DailyReport = {
  id: string;
  createdAt: string;
  updatedAt: string;
  data: {
    date: string;
    text: string;
    source: "gemini" | "local";
    codeReviewed: boolean;
    scheduled: boolean;
  };
};
