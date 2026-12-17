import { describe, expect, it } from "vitest";
import { calendarFile } from "../lib/ical";
import type { Schedule } from "@shared/index";

const start = Date.UTC(2026, 11, 20, 6);
function sample(title: string): Schedule {
  return {
    slots: [
      {
        title,
        id: "7e74cd64-1b1d-48f9-954a-379ab068c50a",
        start,
        end: start + 3600000,
      },
    ],
    conflicts: [],
    free: [],
    availableMinutes: 1380,
  };
}
describe("iCalendar snapshot", () => {
  it("writes UTC dates and escapes newlines and separators in titles", () => {
    const ics = calendarFile(
      [sample("Reja, A; B\r\nATTENDEE:demo\\foo")],
      start,
    );
    expect(ics).toContain("DTSTART:20261220T060000Z\r\nDTEND:20261220T070000Z");
    expect(ics).toContain("SUMMARY:Reja\\, A\\; B\\nATTENDEE:demo\\\\foo");
    expect(ics).not.toContain("\r\nATTENDEE:");
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });
  it("folds UTF-8 text without splitting characters", () => {
    const title = "Ta’lim 📚 ".repeat(11);
    const data = calendarFile([sample(title)], start);
    for (const line of data.split("\r\n"))
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(data.replace(/\r\n /g, "")).toContain("SUMMARY:" + title);
  });
});
