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
