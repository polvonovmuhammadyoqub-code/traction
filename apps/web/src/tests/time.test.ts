import { describe, it, expect } from "vitest";
import { toUTC, localInput } from "../lib/time";
describe("profile wall time", () => {
  it("uses Tashkent regardless of browser locale", () => {
    expect(toUTC("2027-01-02T01:30", "Asia/Tashkent")).toBe(
      "2027-01-01T20:30:00.000Z",
    );
    expect(localInput("2027-01-01T20:30:00.000Z", "Asia/Tashkent")).toBe(
      "2027-01-02T01:30",
    );
  });
  it("rejects skipped and duplicated hours", () => {
    expect(() => toUTC("2026-03-08T02:30", "America/New_York")).toThrow();
    expect(() => toUTC("2026-11-01T01:30", "America/New_York")).toThrow();
  });
});
