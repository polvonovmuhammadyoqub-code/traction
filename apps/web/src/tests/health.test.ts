import { describe, it, expect } from "vitest";
import {
  analyze,
  isHealthMessage,
  dailySummary,
} from "../features/health/analyze";
import {
  estimate,
  summarize,
  kcal,
  keys,
  validUnits,
  reference,
} from "@shared/health";
import { schemas } from "@shared/index";

describe("offline Health analysis", () => {
  it("separates a mixed voice log and keeps a missing portion uncounted", () => {
    const text =
      "Hey Polvonos eyjent, qara man bugun 2 ta tuxum yedim non bilan ysrim soat yugurdim";
    expect(isHealthMessage(text)).toBe(true);
    const log = analyze(text);
    expect(log.items).toEqual([
      { id: "egg", unit: "piece", qty: 2 },
      { id: "bread", unit: "g" },
      { id: "run", unit: "minute", qty: 30 },
    ]);
    expect(summarize(log.items)).toMatchObject({
      minutes: 30,
      low: 155,
      high: 155,
      missing: 1,
    });
    expect(dailySummary(log.items)).toContain("30 daqiqa");
  });
  it("reports liquid volume and minutes separately without subtracting activity", () => {
    const result = analyze(
      "Ikkita tuxum va bir bo‘lak non yedim, yarim soat yugurdim. 0,5 litr suv ichdim",
    );
    const s = summarize(result.items);
    expect(s).toMatchObject({
      minutes: 30,
      water: 500,
      counted: 2,
      missing: 0,
    });
    expect(kcal(s)).toBe("232");
  });
  it("understands grams spoken in Uzbek and shows a variable plov estimate", () => {
    const a = analyze("Ikki yuz ellik gramm osh yedim");
    const b = analyze("250g palov");
    expect(a.items).toEqual([{ id: "plov", qty: 250, unit: "g" }]);
    expect(a.items).toEqual(b.items);
    const s = summarize(a.items);
    expect(s.high).toBeGreaterThan(s.low);
    expect(
      summarize(analyze("Osh yeyapman, kaloriyasini ayt").items),
    ).toMatchObject({ counted: 0, missing: 1 });
  });
  it("does not interpret a plate, an entire loaf or an unrecognised dish as grams", () => {
    expect(
      analyze("1 ta non va bir kosa osh yedim").items.every((row) => !row.qty),
    ).toBe(true);
    expect(analyze("Somsa yedim").items).toEqual([]);
    expect(analyze("Bir osh qoshiq asal").items).toEqual([
      { id: "honey", unit: "g" },
    ]);
    expect(estimate({ id: "run", qty: 45, unit: "minute" })).toBeUndefined();
  });
  it("matches a novel misspelling using the local classifier and flags the guess", () => {
    const result = analyze("100 gramm makaronn yedim");
    expect(result.inferred).toBe(true);
    expect(result.items).toEqual([{ id: "pasta", unit: "g", qty: 100 }]);
  });
  it("declines unsupported or negated statements and protects existing commands", () => {
    expect(analyze("Bugun tuxum yemadim").items).toEqual([]);
    expect(analyze("Ertaga 3 dona olma yeyman").items).toEqual([]);
    for (const s of [
      "Qayd: ikkita tuxum yedim",
      "Ovqatga 30 ming so‘m sarfladim",
      "Ertaga soat 15:00 da uchrashuv",
      "Bugun nima qilishim kerak?",
    ])
      expect(isHealthMessage(s)).toBe(false);
  });
  it("validates every catalog item with supported units", () => {
    for (const id of keys) {
      const units = validUnits(id);
      expect(units.length).toBeGreaterThan(0);
      for (const unit of units) {
        const item = { id, unit, qty: 1 };
        expect(
          schemas.health.safeParse({ date: "2026-04-04", items: [item] })
            .success,
        ).toBe(true);
        if (reference(id).per100)
          expect(estimate(item)?.low).toBeGreaterThan(0);
      }
    }
  });
});

describe("Health confirmation and boundaries", () => {
  it("supports short commands without taking over a planning or spending command", () => {
    expect(isHealthMessage("2 ta tuxum")).toBe(true);
    expect(
      isHealthMessage("Hey Polvonovvs Agent, vazifa: 2 ta olma olish"),
    ).toBe(false);
    expect(isHealthMessage("Tuxum uchun 20 ming sarfladim")).toBe(false);
    expect(analyze("2 ta qovurilgan tuxum").items[0].id).toBe("friedEgg");
  });
  it("requires amounts for water and activities but makes food portions optional", () => {
    const day = { date: "2026-02-03" };
    for (const [id, unit] of [
      ["water", "ml"],
      ["walk", "minute"],
    ])
      expect(
        schemas.health.safeParse({ ...day, items: [{ id, unit }] }).success,
      ).toBe(false);
    expect(
      schemas.health.safeParse({ ...day, items: [{ id: "bread", unit: "g" }] })
        .success,
    ).toBe(true);
    expect(
      schemas.health.safeParse({ ...day, items: [], note: "Somsa" }).success,
    ).toBe(true);
  });
});
