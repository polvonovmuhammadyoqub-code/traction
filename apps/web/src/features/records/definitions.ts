import type { Kind } from "@shared/index";
export type Field = {
  key: string;
  label: string;
  type?:
    | "date"
    | "datetime-local"
    | "email"
    | "textarea"
    | "progress"
    | "checkbox"
    | "tags"
    | "month"
    | "money";
  choices?: Record<string, string>;
  ref?: Kind;
  required?: boolean;
  initial?: string | boolean;
};
const title: Field = { key: "title", label: "Nomi", required: true };
const body: Field = { key: "body", label: "Izoh", type: "textarea" };
const project: Field = { key: "projectId", label: "Loyiha", ref: "projects" };
const subject: Field = { key: "subjectId", label: "Fan", ref: "subjects" };
const progress: Field = {
  key: "progress",
  label: "Bajarildi (%)",
  type: "progress",
  initial: "0",
  required: true,
};
const deadline: Field = { key: "deadline", label: "Muddat", type: "date" };
const tags: Field = {
  key: "tags",
  label: "Teglar (vergul bilan)",
  type: "tags",
};
export const periods = {
  day: "Kunlik",
  week: "Haftalik",
  month: "Oylik",
  year: "Yillik",
};
const repeat: Field = { key: "repeat", label: "Takrorlash", choices: periods };
const reminder: Field = {
  key: "reminder",
  label: "Eslatma",
  type: "datetime-local",
};
const times: Field[] = [
  {
    key: "start",
    label: "Boshlanishi",
    type: "datetime-local",
    required: true,
  },
  { key: "end", label: "Tugashi", type: "datetime-local", required: true },
];
const slot: Field[] = [...times, reminder, repeat, body];
const goal: Field = { key: "goalId", label: "Maqsad", ref: "goals" };
const task: Field[] = [
  {
    key: "priority",
    label: "Ustuvorlik",
    choices: { normal: "Oddiy", high: "Yuqori", low: "Past" },
    initial: "normal",
    required: true,
  },
  { ...deadline, type: "datetime-local" },
  reminder,
  { key: "done", label: "Bajarildi", type: "checkbox" },
  ...times.map((f) => ({ ...f, required: false })),
  repeat,
  body,
];
const currency: Field = {
  key: "currency",
  label: "Valyuta",
  choices: { UZS: "UZS", USD: "USD" },
  initial: "UZS",
  required: true,
};
const amount: Field = {
  key: "amount",
  label: "Summa",
  type: "money",
  required: true,
};
const next: Field = {
  key: "next",
  label: "Keyingi sana",
  type: "datetime-local",
  required: true,
};
const category: Field = {
  key: "categoryId",
  label: "Toifa",
  ref: "categories",
};
const recurring: Field[] = [
  { key: "accountId", label: "Hisob", ref: "accounts", required: true },
  amount,
  currency,
  next,
  { ...repeat, required: true, initial: "month" },
  category,
  project,
];
export const jobLabels = {
  morning: "Ertalabki reja",
  evening: "Kechki xulosa",
  weekly: "Haftalik hisobot",
  monthly: "Oylik hisobot",
  deadline: "Muddatlar",
};
function definition(name: string, plural: string, ...fields: Field[]) {
  return { name, plural, fields: [title, ...fields] };
}
export const definitions = {
  events: definition("Tadbir", "Tadbirlar", ...slot, project, subject),
  goals: definition(
    "Maqsad",
    "Maqsadlar",
    {
      key: "period",
      label: "Davr",
      choices: { ...periods, quarter: "Choraklik" },
      initial: "month",
      required: true,
    },
    progress,
    deadline,
    project,
    body,
  ),
  milestones: definition(
    "Bosqich",
    "Bosqichlar",
    goal,
    project,
    { key: "roadmapId", label: "Yo‘l xaritasi", ref: "roadmaps" },
    progress,
    deadline,
    body,
  ),
  reviews: definition(
    "Tahlil",
    "Tahlillar",
    { key: "date", label: "Sana", type: "date", required: true },
    {
      key: "period",
      label: "Davr",
      choices: { day: "Kunlik", week: "Haftalik" },
      required: true,
      initial: "week",
    },
    body,
  ),
  projects: definition(
    "Loyiha",
    "Loyihalar",
    { key: "stage", label: "Bosqich", initial: "G‘oya" },
    progress,
    { key: "stack", label: "Texnologiyalar" },
    body,
  ),
  roadmaps: definition(
    "Yo‘l xaritasi",
    "Yo‘l xaritalari",
    { ...project, required: true },
    progress,
    deadline,
    body,
  ),
  customers: definition(
    "Mijoz",
    "Mijozlar",
    { ...project, required: true },
    { key: "stage", label: "Holat", required: true, initial: "Yangi" },
    { key: "company", label: "Kompaniya" },
    { key: "email", label: "Email", type: "email" },
    body,
  ),
  meetings: definition(
    "Uchrashuv",
    "Uchrashuvlar",
    { ...project, required: true },
    { key: "customerId", label: "Mijoz", ref: "customers" },
    ...slot,
  ),
  tasks: definition("Vazifa", "Vazifalar", project, goal, ...task),
  subjects: definition("Fan", "Fanlar", body),
  homework: definition(
    "Uy vazifasi",
    "Uy vazifalari",
    { ...subject, required: true },
    ...task,
  ),
  exams: definition(
    "Imtihon",
    "Imtihonlar",
    { ...subject, required: true },
    ...slot,
  ),
  study: definition(
    "Mashg‘ulot",
    "Mashg‘ulotlar",
    { ...subject, required: true },
    ...slot,
  ),
  courses: definition("Kurs", "Kurslar", subject, progress, deadline, body),
  learning: definition(
    "O‘quv maqsadi",
    "O‘quv rejalari",
    subject,
    progress,
    deadline,
    body,
  ),
  competitions: definition(
    "Imkoniyat",
    "Imkoniyatlar",
    { key: "category", label: "Turi", initial: "Tanlov" },
    { key: "stage", label: "Holati", initial: "Rejada" },
    ...slot,
    project,
  ),
  notes: definition(
    "Qayd",
    "Qaydlar",
    body,
    { key: "folder", label: "Papka" },
    tags,
    project,
  ),
  ideas: definition("G‘oya", "G‘oyalar", body),
  journal: definition(
    "Kundalik yozuvi",
    "Kundalik",
    { key: "date", label: "Sana", type: "date", required: true },
    body,
  ),
  preferences: definition(
    "Xotira",
    "Xotiralar",
    { key: "value", label: "Qiymat", type: "textarea", required: true },
    { key: "category", label: "Toifa" },
    {
      key: "approved",
      label: "Agentga ushbu qaydni topishga ruxsat beraman",
      type: "checkbox",
    },
  ),
  jobs: definition(
    "Jadval",
    "Jadvallar",
    {
      key: "type",
      label: "Hisobot",
      choices: jobLabels,
      initial: "morning",
      required: true,
    },
    next,
    { ...repeat, initial: "day", required: true },
    { key: "enabled", label: "Faol", type: "checkbox", initial: true },
  ),
  categories: definition("Toifa", "Toifalar"),
  budgets: definition(
    "Byudjet",
    "Byudjetlar",
    amount,
    currency,
    { key: "month", label: "Oy", type: "month", required: true },
    category,
    project,
  ),
  savings: definition(
    "Jamg‘arma",
    "Jamg‘armalar",
    amount,
    currency,
    {
      key: "saved",
      label: "Yig‘ilgan",
      type: "money",
      required: true,
      initial: "0",
    },
    deadline,
    body,
  ),
  expenses: definition("Doimiy xarajat", "Doimiy xarajatlar", ...recurring),
  subscriptions: definition("Obuna", "Obunalar", ...recurring),
  transactions: definition(
    "Tranzaksiya",
    "Tranzaksiyalar",
    { key: "accountId", label: "Hisob", required: true, ref: "accounts" },
    amount,
    currency,
    {
      key: "type",
      label: "Turi",
      required: true,
      choices: { income: "Kirim", expense: "Xarajat" },
      initial: "expense",
    },
    { key: "date", label: "Sana", type: "date", required: true },
    category,
    project,
  ),
} satisfies Partial<Record<Kind, ReturnType<typeof definition>>>;
export type Collection = keyof typeof definitions;
