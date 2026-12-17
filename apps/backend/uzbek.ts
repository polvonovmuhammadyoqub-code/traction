import { spokenAmount } from "./speech";
import type { RecordItem } from "@prisma/client";
import { DateTime } from "luxon";
import { schemas } from "../../packages/shared";
import { data, report, schedule } from "./domain";
import { askGeminiSafe } from "./gemini";

const DEFAULT_HELP =
  "Masalan, Bugungi rejam, Haftalik hisobot, Vazifa: Kitob o‘qish, Ertaga soat 15:00 da uchrashuv. task, goal, progress, income, expense, report";

const days = { ertangi: 1, bugun: 0, ertaga: 1, indinga: 2, kecha: -1 };
const periods = {
  kunlik: "day",
  haftalik: "week",
  oylik: "month",
  yillik: "year",
} as const;
const categories = new Map([
  ["transportga", "Transport"],
  ["taksiga", "Taksi"],
  ["ovqatga", "Ovqat"],
  ["kursga", "Kurs"],
  ["bozorga", "Bozor"],
  ["yo'lga", "Yo‘l"],
]);

export function uzbek(text: string, now: DateTime, records: RecordItem[]) {
  const clean = text
    .replace(/^(?:hey )?(?:nexora|polvonovvs)(?: agent)?[,! ]+ */i, "")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[.!?]+$/, "");
  const command = clean.toLowerCase().replace(/[ʻʼ’‘\x60]/g, "'");
  if (
    /^(?:startaplarim|loyihalarim)(?:da qanday yangiliklar bor|ni ko'rsat)?$/.test(
      command,
    )
  ) {
    const projects = records.filter((r) => r.kind === "projects");
    const stats = new Map(
      projects.map((r) => [
        r.id,
        { id: r.id, title: data(r).title, open: 0, customers: 0 },
      ]),
    );
    for (const row of records) {
      const d = data(row),
        project = stats.get(d.projectId ?? "");
      if (!project) continue;
      if (row.kind === "tasks" && !d.done) project.open++;
      if (row.kind === "customers") project.customers++;
    }
    const list = [...stats.values()].slice(0, 20);
    return {
      projects: list,
      count: projects.length,
      reply: list.length
        ? list
            .slice(0, 5)
            .map(
              (p) =>
                p.title +
                " — " +
                p.open +
                " ta ochiq vazifa, " +
                p.customers +
                " ta mijoz",
            )
            .join(". ")
        : "Hali loyiha kiritilmagan.",
    };
  }
  if (
    /^(?:maqsadlarim|maqsadlarimni ko'rsat|ochiq vazifalar(?:im)?|vazifalarim|mijozlarim)$/.test(
      command,
    )
  ) {
    const kind = command.startsWith("maqsad")
      ? "goals"
      : command.startsWith("mijoz")
        ? "customers"
        : "tasks";
    const items = records.filter((r) => r.kind === kind && !data(r).done);
    const summary = items
      .slice(0, 5)
      .map(
        (r) =>
          data(r).title +
          (kind === "goals" ? " " + data(r).progress + "%" : ""),
      );
    return {
      reply: items.length
        ? items.length + " ta. " + summary.join(". ")
        : "Hozircha yozuv yo‘q.",
    };
  }
  if (command.startsWith("xotira: ")) {
    const key = command.slice(8).trim();
    const matches = records.filter(
      (r) =>
        r.kind === "preferences" &&
        schemas.preferences.parse(r.data).approved &&
        data(r)
          .title?.toLowerCase()
          .replace(/[ʻʼ’‘]/g, "'") === key,
    );
    // Keep just a reference. The client checks approval again before displaying it.
    return matches.length === 1
      ? { memoryId: matches[0].id, reply: "Xotiradagi qayd" }
      : {
          help: "Xotirada aynan shu nomli bitta tasdiqlangan qayd bo‘lishi kerak.",
        };
  }
  const goal = /^(kunlik|haftalik|oylik|yillik) maqsad:?(?: )(.+)$/i.exec(
    clean,
  );
  if (goal)
    return {
      kind: "goals",
      input: schemas.goals.parse({
        title: goal[2],
        period: periods[goal[1].toLowerCase() as keyof typeof periods],
      }),
    };
  if (/^(?:eslatma|qayd|g'oya): .+/.test(command)) {
    const title = clean.slice(clean.indexOf(":") + 1).trim();
    return command.startsWith("g'oya")
      ? { kind: "ideas", input: schemas.ideas.parse({ title }) }
      : { kind: "notes", input: schemas.notes.parse({ title }) };
  }
  const summary =
    /^(kunlik|haftalik|oylik|yillik) hisobot(?:ni)?(?: ko'rsat)?$/.exec(
      command,
    );
  if (summary || /^(bu oy|bugun) qancha (?:pul )?sarfladim$/.test(command)) {
    const period = summary
      ? periods[summary[1] as keyof typeof periods]
      : command.startsWith("bugun")
        ? "day"
        : "month";
    const result = report(records, now, period);
    const expenses = result.totals
      .filter((t) => t.expense !== "0.00")
      .map((t) => t.expense + " " + t.currency);
    return {
      report: result,
      reply: expenses.length
        ? "Xarajatlar — " + expenses.join(", ") + "."
        : "Bu davrda xarajat qayd etilmagan.",
    };
  }
  const agenda =
    /^(bugun|ertaga|ertangi|indinga)(?:gi)? (?:nima(?:lar)? qilishim kerak|(?:reja|vazifa)(?:lar)?(?:i?m)?(?:ni)?(?: ko'rsat)?)$/.exec(
      command,
    );
  if (agenda) {
    const day = now.plus({ days: days[agenda[1] as keyof typeof days] });
    const { slots } = schedule(
      records.filter((r) => r.kind !== "tasks" || !data(r).done),
      day,
    );
    const titles = new Map(records.map((r) => [r.id, data(r).title]));
    const timed = new Set(slots.map((s) => s.id));
    const due = records.filter(
      (r) =>
        r.kind === "tasks" &&
        !data(r).done &&
        !timed.has(r.id) &&
        data(r).deadline &&
        DateTime.fromISO(data(r).deadline!, { zone: now.zone }).hasSame(
          day,
          "day",
        ),
    );
    const items = slots.map(
      (s) =>
        DateTime.fromMillis(s.start, { zone: now.zone }).toFormat("HH:mm") +
        " " +
        titles.get(s.id),
    );
    items.push(...due.map((r) => "Vazifa: " + data(r).title));
    return {
      briefing: {
        date: day.toISODate(),
        count: items.length,
        items: items.slice(0, 20),
      },
      reply: items.length
        ? items.slice(0, 5).join(". ") +
          (items.length > 5 ? " va yana " + (items.length - 5) + " ta." : "")
        : "Bu kunga rejalashtirilgan ish yo‘q.",
    };
  }
  const create = /^(vazifa|yangi loyiha)(?:[: ]+)(.+)$/i.exec(clean);
  if (create)
    return create[1].toLowerCase() === "vazifa"
      ? { kind: "tasks", input: schemas.tasks.parse({ title: create[2] }) }
      : {
          kind: "projects",
          input: schemas.projects.parse({ title: create[2] }),
        };
  const event =
    /^(bugun|ertaga|indinga) (?:soat )?(\d{1,2})(?::(\d{2}))? ?(?:da|ga) (.+)$/i.exec(
      clean,
    );
  if (event) {
    const day = now.plus({
      days: days[event[1].toLowerCase() as keyof typeof days],
    });
    const hour = Number(event[2]),
      minute = Number(event[3] ?? 0);
    const start = day.set({ hour, minute, second: 0, millisecond: 0 });
    if (
      !start.isValid ||
      start.hour !== hour ||
      start.minute !== minute ||
      start <= now ||
      start.getPossibleOffsets().length !== 1
    )
      return {
        help: "Kelajakdagi aniq vaqtni kiriting. Masalan, ertaga soat 15:00 da uchrashuv.",
      };
    const end = start.plus({ minutes: 60 });
    const conflict =
      schedule(records, start).slots.some(
        (s) => s.start < +end && s.end > +start,
      ) ||
      (!start.hasSame(end, "day") &&
        schedule(records, end).slots.some(
          (s) => s.start < +end && s.end > +start,
        ));
    return {
      kind: "events",
      input: schemas.events.parse({
        title: event[4],
        start: start.toUTC().toISO(),
        end: end.toUTC().toISO(),
      }),
      conflict,
      reply:
        (conflict ? "Bu vaqt band. " : "") +
        start.toFormat("yyyy-MM-dd HH:mm") +
        " — " +
        event[4] +
        ", 60 daqiqa. Saqlaymi?",
    };
  }
  const money =
    /^(?:(bugun|kecha) )?(?:(transportga|taksiga|ovqatga|kursga|bozorga|yo'lga) )?(\d{1,15}(?:[.,]\d{1,2})?)(?: (ming|million))?(?: (so'm|som|uzs|usd|dollar))? (sarfladim|ketdi|to'ladim|oldim|topdim|tushdi)$/.exec(
      spokenAmount(command.replace(/(\d) (?=\d{3}(?: |$))/g, "$1")),
    );
  if (money) {
    const [, when, category, value, scale, unit, verb] = money;
    const income = ["oldim", "topdim", "tushdi"].includes(verb);
    if ((income && category) || (!unit && !scale) || verb === "oldim")
      return { help: "Summa, valyuta va kirim yoki xarajatni aniqlashtiring." };
    const currency = unit === "usd" || unit === "dollar" ? "USD" : "UZS";
    const accounts = records.filter(
      (r) => r.kind === "accounts" && data(r).currency === currency,
    );
    if (accounts.length !== 1)
      return {
        help: accounts.length
          ? "Hisobni tanlab, operatsiyani Moliya bo‘limida kiriting."
          : currency + " hisobini yarating.",
      };
    const [whole, fraction = ""] = value.replace(",", ".").split(".");
    const amount = scale
      ? BigInt(
          whole + fraction.padEnd(scale === "ming" ? 3 : 6, "0"),
        ).toString()
      : value.replace(",", ".");
    const title = categories.get(category) ?? (income ? "Kirim" : "Xarajat");
    const matches = records.filter(
      (r) =>
        r.kind === "categories" &&
        data(r).title?.toLowerCase() === title.toLowerCase(),
    );
    const input = schemas.transactions.parse({
      title,
      type: income ? "income" : "expense",
      amount,
      currency,
      accountId: accounts[0].id,
      categoryId: matches.length === 1 ? matches[0].id : undefined,
      date: now.minus({ days: when === "kecha" ? 1 : 0 }).toISODate(),
    });
    return {
      kind: "transactions",
      input,
      reply:
        title +
        " — " +
        amount +
        " " +
        currency +
        ", " +
        data(accounts[0]).title +
        ". Saqlaymi?",
    };
  }
  return {
    help: DEFAULT_HELP,
  };
}

function buildUserContext(now: DateTime, records: RecordItem[]): string {
  const projects = records
    .filter((r) => r.kind === "projects")
    .slice(0, 5)
    .map((r) => data(r).title)
    .filter(Boolean);
  const openTasks = records
    .filter((r) => r.kind === "tasks" && !data(r).done)
    .slice(0, 5)
    .map((r) => data(r).title)
    .filter(Boolean);

  return [
    `Bugungi sana: ${now.toISODate() ?? ""}`,
    `Faol loyihalar (${projects.length}): ${projects.join(", ") || "yo‘q"}`,
    `Ochiq vazifalar (${openTasks.length}): ${openTasks.join(", ") || "yo‘q"}`,
  ].join("\n");
}

const UZBEK_SYSTEM_INSTRUCTION =
  "Sen NEXORA OS shaxsiy yordamchisisiz. Foydalanuvchiga o‘zbek tilida (lotin yozuvida) qisqa, aniq va foydali javob ber. " +
  "Agar foydalanuvchi vazifa, qayd, uchrashuv yoki hisobot yaratmoqchi bo‘lsa, qisqacha buyruq namunasini ham eslatib o‘t " +
  "(masalan: 'Vazifa: ...', 'Qayd: ...', 'Bugungi rejam', 'Haftalik hisobot'). " +
  "Faqat berilgan kontekstga tayan, yo‘q ma'lumotni to‘qib chiqarma.";

/**
 * Runs deterministic Uzbek command parsing first, and falls back to Gemini
 * for general conversational queries when configured.
 */
export async function uzbekWithGemini(
  text: string,
  now: DateTime,
  records: RecordItem[],
) {
  const local = uzbek(text, now, records);
  if (!("help" in local) || local.help !== DEFAULT_HELP) {
    return local;
  }

  const prompt = `${buildUserContext(now, records)}\n\nFoydalanuvchi xabari: ${text}`;
  const reply = await askGeminiSafe(prompt, {
    systemInstruction: UZBEK_SYSTEM_INSTRUCTION,
  });

  return reply ? { reply, source: "gemini" as const } : local;
}
