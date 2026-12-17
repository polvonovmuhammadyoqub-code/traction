import { it, expect } from "vitest";
import { minor, decimal } from "./domain";
import { schemas } from "../../packages/shared";
it("uses exact signed minor units", () => {
  expect(decimal(minor("0.1") + minor("0.20"))).toBe("0.30");
  expect(decimal(-minor("0.01"))).toBe("-0.01");
  expect(decimal(minor("999999999999999.99"))).toBe("999999999999999.99");
});
it("rejects unknown secret fields and card-like notes", () => {
  expect(schemas.notes.safeParse({ title: "test", pin: "1234" }).success).toBe(
    false,
  );
  expect(
    schemas.notes.safeParse({ title: "0000 0000 0000 0000" }).success,
  ).toBe(false);
});
import { telegramDemo } from "./telegram-demo";
import { spokenAmount } from "./speech";
it("recognizes spoken Uzbek amounts without altering ambiguous text", () => {
  expect(spokenAmount("transportga yigirma besh ming so'm ketdi")).toBe(
    "transportga 25 ming so'm ketdi",
  );
  expect(spokenAmount("ikki yuz o'ttiz uch dollar topdim")).toBe(
    "233 dollar topdim",
  );
  expect(spokenAmount("besh olti ming ketdi")).toBe("besh olti ming ketdi");
});
it("isolates simulated drafts, confirms once, never sends and clears on revoke", () => {
  const a = telegramDemo(),
    b = telegramDemo();
  const [message] = a.sync();
  const draft = a.draft(message.id, "Demo javob");
  expect(() => b.confirm(draft.id)).toThrow();
  expect(a.confirm(draft.id)).toMatchObject({ sent: false, simulated: true });
  expect(() => a.confirm(draft.id)).toThrow();
  a.revoke();
  expect(a.status().history).toEqual([]);
  expect(() => a.sync()).toThrow();
});

import { DateTime } from "luxon";
import { askGeminiSafe, getGeminiModel, isGeminiConfigured } from "./gemini";
import { uzbekWithGemini } from "./uzbek";

it("initializes Gemini lazily and falls back safely when unconfigured", async () => {
  const prevKey = process.env.GEMINI_API_KEY;
  const prevModel = process.env.GEMINI_MODEL;
  try {
    delete process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_MODEL;

    expect(isGeminiConfigured()).toBe(false);
    expect(getGeminiModel()).toBe("gemini-3.5-flash-lite");
    expect(await askGeminiSafe("Salom")).toBeNull();

    process.env.GEMINI_MODEL = "gemini-2.5-flash";
    expect(getGeminiModel()).toBe("gemini-2.5-flash");

    const now = DateTime.fromISO("2026-01-10T10:00:00", {
      zone: "Asia/Tashkent",
    });
    const deterministic = await uzbekWithGemini("Vazifa: Test", now, []);
    expect(deterministic).toMatchObject({
      kind: "tasks",
      input: { title: "Test" },
    });

    const fallback = await uzbekWithGemini("Salom, yordam kerak", now, []);
    expect("help" in fallback && fallback.help).toBeTruthy();
  } finally {
    if (prevKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = prevKey;
    if (prevModel === undefined) delete process.env.GEMINI_MODEL;
    else process.env.GEMINI_MODEL = prevModel;
  }
});
