import {
  keys,
  validUnits,
  summarize,
  type HealthItem,
  type HealthKey,
  type Unit,
} from "@shared/health";

// Local, supervised 1-nearest-neighbor classifier. These are synthetic examples,
// not a log of user messages. Train on character n-grams instead of exact phrases
// so that spelling variants in speech transcripts can match the same concept.
const examples: Record<HealthKey, string> = {
  egg: "tuxum tuxumni tuxumlar tuhum tuxim",
  friedEgg: "friedegg",
  bread: "non nonni nondan baton",
  plov: "osh oshni oshdan palov palovni palovdan plov",
  rice: "guruch guruchni gurich",
  pasta: "makaron makarondan pasta",
  buckwheat: "grechka grechki",
  potato: "kartoshka kartoshkani kartoshkadan",
  chicken: "tovuq tovuqni tovuqdan",
  beef: "qiyma qiymadan",
  lentils: "yasmiq",
  chickpeas: "no'xat noxat",
  milk: "sut sutni sutdan",
  yogurt: "yogurt yoghurt yo'gurt",
  apple: "olma olmani olmadan",
  banana: "banan bananni banandan",
  orange: "apelsin apelsinni",
  pear: "nok nokni",
  peach: "shaftoli shaftolini",
  strawberry: "qulupnay qulpinay",
  watermelon: "tarvuz tarvuzdan",
  grapes: "uzum uzumdan",
  avocado: "avokado avocado",
  carrot: "sabzi sabzini",
  tomato: "pomidor pomidorni pamidor",
  cucumber: "bodring bodringni",
  almond: "bodom bodomdan",
  walnut: "yong'oq yongoq",
  honey: "asal asaldan",
  butter: "sariyog' saryog' sariyog",
  water: "suv suvni suvdan",
  run: "yugurdim yugurish yuguraman yugurib yugurayotgan yuguryapman yugurvoman yugurishim",
  walk: "yurdim yurish sayr piyoda",
  bike: "velosiped velosipedda velosibed",
  swim: "suzdim suzish suzyapman",
  exercise: "mashq mashqlar mashqim trenirovka",
  football: "futbol futbolni",
};
function features(word: string) {
  const input = "^" + word + "$";
  const set = new Set<string>();
  for (const size of [2, 3])
    for (let i = 0; i <= input.length - size; i++)
      set.add(input.slice(i, i + size));
  return set;
}
const training = keys.flatMap((id) =>
  examples[id].split(" ").map((word) => ({ id, word, vector: features(word) })),
);
const exact = new Map(training.map(({ word, id }) => [word, id]));
function classify(word: string) {
  const known = exact.get(word);
  if (known) return { id: known, inferred: false };
  if (word.length < 5 || word.length > 20 || !/^[a-z']+$/.test(word)) return;
  const input = features(word);
  const scores = new Map<HealthKey, number>();
  for (const sample of training) {
    if (Math.abs(word.length - sample.word.length) > 3) continue;
    let common = 0;
    for (const key of input) if (sample.vector.has(key)) common++;
    const cosine = common / Math.sqrt(input.size * sample.vector.size);
    if (cosine > (scores.get(sample.id) ?? 0)) scores.set(sample.id, cosine);
  }
  const [best, next] = [...scores].sort((a, b) => b[1] - a[1]);
  if (best && best[1] >= 0.64 && best[1] - (next?.[1] ?? 0) > 0.12)
    return { id: best[0], inferred: true };
}

const digits: Record<string, number> = {
  bir: 1,
  bitta: 1,
  bita: 1,
  ikkita: 2,
  ikki: 2,
  uch: 3,
  uchta: 3,
  "to'rt": 4,
  besh: 5,
  olti: 6,
  yetti: 7,
  sakkiz: 8,
  "to'qqiz": 9,
  "o'n": 10,
  yigirma: 20,
  "o'ttiz": 30,
  qirq: 40,
  ellik: 50,
  oltmish: 60,
  yetmish: 70,
  sakson: 80,
  "to'qson": 90,
};
function normalize(text: string) {
  return text
    .toLowerCase()
    .replace(/[‘’`ʻʼ]/g, "'")
    .replace(/(\d),(\d)/g, "$1.$2")
    .replace(/(\d)([a-z])/g, "$1 $2")
    .replace(/(\d)\s*\/\s*(\d)/g, "$1/$2")
    .replace(/\b(?:ysrim|yarimta|yarim|1\/2)\b/g, "0.5")
    .replace(/\b(bir|ikki|uch) (?:va )?0\.5\b/g, (_, n: string) =>
      String(digits[n] + 0.5),
    )
    .replace(/\b(to'rt|besh|olti|yetti|sakkiz|to'qqiz)ta\b/g, "$1")
    .replace(/\b(?:qovurilgan|qovurma) tuxum\b/g, "friedegg")
    .replace(/\b(?:piyoda yurdim|sayr qildim)\b/g, "yurdim")
    .replace(/\b(?:osh qoshiq|osh tuzi|osh qozon)\b/g, "boshqa")
    .replace(
      /\b(?:qaynatilgan|pishgan|pishirilgan|yangi|o'rtacha|toza|katta|kichik|oq|dona katta|roppa-rosa|taxminan|qizil)\b/g,
      " ",
    )
    .replace(/\b([a-z']+) yuz\b/g, (m: string, n: string) =>
      digits[n] && digits[n] < 10 ? String(digits[n] * 100) : m,
    )
    .replace(/\byuz\b/g, "100")
    .replace(/\s+/g, " ")
    .trim();
}
const measures: Record<string, [Unit, number]> = {
  g: ["g", 1],
  gr: ["g", 1],
  gramm: ["g", 1],
  gram: ["g", 1],
  kg: ["g", 1000],
  kilo: ["g", 1000],
  kilogramm: ["g", 1000],
  ta: ["piece", 1],
  dona: ["piece", 1],
  "bo'lak": ["slice", 1],
  bolak: ["slice", 1],
  tilim: ["slice", 1],
  ml: ["ml", 1],
  millilitr: ["ml", 1],
  l: ["ml", 1000],
  litr: ["ml", 1000],
  soat: ["minute", 60],
  soatcha: ["minute", 60],
  daqiqa: ["minute", 1],
  daqiqacha: ["minute", 1],
  min: ["minute", 1],
  minut: ["minute", 1],
  daq: ["minute", 1],
};
type Quantity = { value: number; unit?: Unit };
type Entity = { id: HealthKey; inferred: boolean };
type Token = Quantity | Entity | string;
function lex(text: string) {
  const words = normalize(text).match(/-?\d+(?:\.\d+)?|[a-z']+|[,;.!?]/g) ?? [];
  const tokens: Token[] = [];
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    let value = Object.hasOwn(digits, word) ? digits[word] : Number(word);
    if (!Number.isFinite(value)) {
      tokens.push(classify(word) ?? word);
      continue;
    }
    if (value >= 100 && value % 100 === 0 && digits[words[i + 1]] > 0)
      value += digits[words[++i]];
    if (
      value >= 10 &&
      value % 10 === 0 &&
      digits[words[i + 1]] > 0 &&
      digits[words[i + 1]] < 10
    )
      value += digits[words[++i]];
    const u = words[i + 1];
    if (Object.hasOwn(measures, u)) {
      const [unit, factor] = measures[u];
      i++;
      tokens.push({ unit, value: Math.round(value * factor * 1000) / 1000 });
    } else tokens.push({ value });
  }
  return tokens;
}

export type Analysis = {
  items: HealthItem[];
  inferred: boolean;
  warning?: string;
};
export function analyze(text: string): Analysis {
  const normalized = normalize(text);
  if (
    /\b(?:[a-z']+(?:madim|mayman|maganman|moqchiman)|emas|ertaga|yemasdan|hech)\b/.test(
      normalized,
    )
  )
    return {
      items: [],
      inferred: false,
      warning:
        "Inkor yoki reja uchradi. Faqat bo‘lib o‘tgan ishlarni alohida kiriting.",
    };
  const tokens = lex(text);
  const items: HealthItem[] = [];
  const used = new Set<number>();
  let inferred = false;
  let ambiguous = false;
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (typeof token === "string" || !("id" in token)) continue;
    const { id } = token;
    const options = validUnits(id);
    let entry: HealthItem = { id, unit: options[0] };

    inferred ||= token.inferred;
    // Give the next item priority over a trailing quantity, e.g. "non 2 ta tuxum".
    for (const j of [i - 1, i + 1]) {
      const near = tokens[j],
        after = tokens[j + 1];
      if (
        !near ||
        typeof near === "string" ||
        !("value" in near) ||
        used.has(j)
      )
        continue;
      if (j > i && typeof after === "object" && "id" in after) continue;
      const unit = near.unit ?? "piece";
      if (
        !options.includes(unit) ||
        near.value <= 0 ||
        (!near.unit && near.value > 20)
      ) {
        ambiguous = true;
        continue;
      }
      entry = { id, unit, qty: near.value };
      used.add(j);
      break;
    }
    items.push(entry);
  }
  if (items.length > 20)
    return {
      items: [],
      inferred: false,
      warning: "Qayd juda uzun. Uni qismlarga ajrating.",
    };
  const extra = tokens.some(
    (t, i) => typeof t === "object" && "value" in t && !used.has(i),
  );
  const warning = !items.length
    ? "Tanish mahsulot yoki harakat topilmadi. Ro‘yxatdan tanlang yoki izoh yozing."
    : ambiguous || extra
      ? "Ayrim miqdorlar aniq emas. Har bir qatorni tekshiring."
      : undefined;
  return { items, inferred, warning };
}

export function isHealthMessage(text: string) {
  const s = normalize(text);
  if (
    /\b(?:vazifa|qayd|eslatma|maqsad|g'oya|xotira|loyiha|task|goal|progress|uchrashuv|rejam)\b/.test(
      s,
    ) ||
    /\b(?:som|so'm|ming|uzs|dollar|xarajat|sotib|sarfladim|to'ladim|ketdi|pul)\b/.test(
      s,
    )
  )
    return false;
  return (
    /^(?:health|salomatlik)\s*[: ]/.test(s) ||
    /\b(?:yedim|yeb|yeyapman|yeyabman|yeganman|ichdim|ichayapman|yugurdim|yurdim|suzdim|kaloriya[a-z]*|kaloriy[a-z]*|kkal)\b/.test(
      s,
    ) ||
    (/\b(?:ta|dona|soat|daqiqa|minut|ml|gramm|gram|gr|g|litr|kg)\b/.test(s) &&
      analyze(text).items.length > 0)
  );
}
export function dailySummary(items: HealthItem[]) {
  const { groups, minutes, water, activities, missing } = summarize(items);
  const notes: string[] = [];
  if (groups.length) {
    const types = new Set(
      items
        .filter((l) => l.unit !== "minute" && l.id !== "water")
        .map((l) => l.id),
    );
    notes.push(
      "Kundalikda " + types.size + " xil mahsulot yoki taom qayd etilgan.",
    );
    if (groups.includes("Meva") && groups.includes("Sabzavot"))
      notes.push("Meva ham, sabzavot ham qayd etilgan.");
    if (types.has("plov"))
      notes.push(
        "Osh uchun ko‘rsatilgan oraliq retseptdagi yog‘ va go‘shtga bog‘liq.",
      );
  }
  if (activities.length)
    notes.push(
      activities.join(", ") + (minutes ? " · " + minutes + " daqiqa." : "."),
    );
  if (water) notes.push("Suv · " + water + " ml.");
  if (missing)
    notes.push(
      missing + " ta mahsulot miqdori kiritilmagan. Ular hisobga kirmadi.",
    );
  if (
    groups.length &&
    !groups.includes("Meva") &&
    !groups.includes("Sabzavot") &&
    !groups.includes("Aralash taom")
  )
    notes.push(
      "Meva yoki sabzavot ham yegan bo‘lsangiz, ularni alohida qayd etishingiz mumkin.",
    );
  if (!items.length)
    notes.push(
      "Ovqat, suv yoki harakat qo‘shing. Kunlik tahlil shu yerda ko‘rinadi.",
    );
  return notes.join(" ");
}
