import { z } from "zod";

export const units = {
  g: "g",
  piece: "dona",
  slice: "bo‘lak",
  ml: "ml",
  minute: "daqiqa",
};
export type Unit = keyof typeof units;
type Group =
  | "Oqsil"
  | "Don va kraxmal"
  | "Meva"
  | "Sabzavot"
  | "Sut mahsulotlari"
  | "Yong‘oq"
  | "Boshqa"
  | "Aralash taom"
  | "Suv"
  | "Harakat";
type Reference = {
  label: string;
  group: Group;
  fdc?: number;
  per100?: readonly [number, number];
  units: Partial<Record<Unit, number>>;
};
const food = (
  label: string,
  group: Group,
  fdc: number,
  kcal: number,
  piece?: number,
): Reference => ({
  label,
  group,
  fdc,
  per100: [kcal, kcal],
  units: piece ? { piece, g: 1 } : { g: 1 },
});
const activity = (label: string): Reference => ({
  label,
  group: "Harakat",
  units: { minute: 1 },
});

// USDA FoodData Central SR Legacy, kcal per 100 g edible portion. Unit weights in grams.
// Plov has no single nutritional value. Show two illustrative cooked recipes per 100 g,
// using rice, cooked beef, boiled carrot (FDC 170394) and sunflower oil (FDC 171017).
function plov(rice: number, beef: number, carrot: number, oil: number) {
  return (130 * rice + 232 * beef + 35 * carrot + 884 * oil) / 100;
}
export const catalog = {
  egg: food("Qaynatilgan tuxum", "Oqsil", 173424, 155, 50),
  friedEgg: food("Qovurilgan tuxum", "Oqsil", 173423, 196, 46),
  bread: {
    ...food("Oq non", "Don va kraxmal", 174924, 266),
    units: { g: 1, slice: 29 },
  },
  plov: {
    label: "Osh (palov)",
    group: "Aralash taom",
    units: { g: 1 },
    per100: [plov(68, 15, 12, 5), plov(53, 22, 12, 13)],
  },
  rice: food("Pishgan guruch", "Don va kraxmal", 168878, 130),
  pasta: food("Pishgan makaron", "Don va kraxmal", 169737, 158),
  buckwheat: food("Pishgan grechka", "Don va kraxmal", 170686, 92),
  potato: food("Qaynatilgan kartoshka", "Don va kraxmal", 170440, 86),
  chicken: food("Pishgan tovuq filesi", "Oqsil", 171477, 165),
  beef: food("Pishgan mol qiymasi", "Oqsil", 174033, 232),
  lentils: food("Pishgan yasmiq", "Oqsil", 172421, 116),
  chickpeas: food("Pishgan no‘xat", "Oqsil", 173757, 164),
  milk: {
    ...food("Sut (3,25%)", "Sut mahsulotlari", 171265, 61),
    units: { ml: 1.03, g: 1 },
  },
  yogurt: food("Tabiiy yogurt", "Sut mahsulotlari", 171284, 61),
  apple: food("Olma", "Meva", 171688, 52, 182),
  banana: food("Banan", "Meva", 173944, 89, 118),
  orange: food("Apelsin", "Meva", 169097, 47, 131),
  pear: food("Nok", "Meva", 169118, 57, 178),
  peach: food("Shaftoli", "Meva", 169928, 39, 150),
  strawberry: food("Qulupnay", "Meva", 167762, 32, 12),
  watermelon: food("Tarvuz", "Meva", 167765, 30),
  grapes: food("Uzum", "Meva", 174683, 69),
  avocado: food("Avokado", "Meva", 171705, 160),
  carrot: food("Sabzi", "Sabzavot", 170393, 41, 61),
  tomato: food("Pomidor", "Sabzavot", 170457, 18, 123),
  cucumber: food("Bodring", "Sabzavot", 168409, 15),
  almond: food("Bodom", "Yong‘oq", 170567, 579, 1.2),
  walnut: food("Yong‘oq", "Yong‘oq", 170187, 654),
  honey: food("Asal", "Boshqa", 169640, 304),
  butter: food("Sariyog‘", "Boshqa", 173410, 717),
  water: { label: "Suv", group: "Suv", units: { ml: 1 } },
  run: activity("Yugurish"),
  walk: activity("Piyoda yurish"),
  bike: activity("Velosiped"),
  swim: activity("Suzish"),
  exercise: activity("Mashq"),
  football: activity("Futbol"),
} satisfies Record<string, Reference>;

export type HealthKey = keyof typeof catalog;
export const keys = Object.keys(catalog) as HealthKey[];
export const reference = (id: HealthKey): Reference => catalog[id];
export const validUnits = (id: HealthKey) =>
  Object.keys(catalog[id].units) as Unit[];
const limits: Record<Unit, number> = {
  g: 10000,
  ml: 10000,
  minute: 1440,
  piece: 200,
  slice: 100,
};
export const healthItem = z
  .strictObject({
    id: z.enum(keys),
    unit: z.enum(["g", "piece", "slice", "minute", "ml"]),
    qty: z.number().positive().max(10000).optional(),
  })
  .refine(
    (line) =>
      validUnits(line.id).includes(line.unit) &&
      (line.qty === undefined
        ? !!reference(line.id).per100
        : line.qty <= limits[line.unit]),
    "Check portion and unit",
  );
export type HealthItem = z.infer<typeof healthItem>;

export function estimate(line: HealthItem) {
  const ref = reference(line.id);
  const multiplier = ref.units[line.unit];
  if (
    !line.qty ||
    line.qty <= 0 ||
    !Number.isFinite(line.qty) ||
    line.qty > limits[line.unit] ||
    !multiplier ||
    !ref.per100
  )
    return;
  const grams = line.qty * multiplier;
  return {
    grams,
    low: (ref.per100[0] * grams) / 100,
    high: (ref.per100[1] * grams) / 100,
  };
}
export function summarize(lines: HealthItem[]) {
  let low = 0,
    high = 0,
    counted = 0,
    missing = 0,
    minutes = 0,
    water = 0;
  const groups = new Set<Group>();
  const activities = new Set<string>();
  for (const line of lines) {
    const ref = reference(line.id);
    if (line.unit === "minute") {
      minutes += line.qty ?? 0;
      activities.add(ref.label);
      continue;
    }
    if (line.id === "water") {
      water += line.qty ?? 0;
      continue;
    }
    groups.add(ref.group);
    const amount = estimate(line);
    if (!amount) {
      missing++;
      continue;
    }
    low += amount.low;
    high += amount.high;
    counted++;
  }
  return {
    low,
    high,
    counted,
    missing,
    minutes,
    water,
    groups: [...groups],
    activities: [...activities],
  };
}
export function kcal({ low, high }: { low: number; high: number }) {
  const a = Math.round(low),
    b = Math.round(high);
  return a === b ? (a < 1 ? "<1" : String(a)) : a + "–" + b;
}
