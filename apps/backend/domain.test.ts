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
