import type { Schedule } from "@shared/index";

// RFC 5545 counts UTF-8 octets, including the continuation space.
function fold(line: string) {
  const encoder = new TextEncoder();
  let n = 0,
    out = "";
  for (const char of line) {
    const width = encoder.encode(char).length;
    if (n + width > 75) {
      out += "\r\n ";
      n = 1;
    }
    out += char;
    n += width;
  }
  return out;
}
function escapeText(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/[,;]/g, "\\$&")
    .replace(/[\u0000-\u001f\u007f]/g, " ");
}
function instant(ms: number) {
  return new Date(ms)
    .toISOString()
    .replace(/\.\d+Z$/, "Z")
    .replace(/[-:]/g, "");
}
// Export exactly the timed intervals visible on the selected days, no future recurrences.
export function calendarFile(days: Schedule[], now = Date.now()) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//NEXORA OS//Planner//UZ",
    "CALSCALE:GREGORIAN",
  ];
  for (const { slots } of days) {
    for (const slot of slots) {
      lines.push(
        "BEGIN:VEVENT",
        "UID:" + slot.id + "-" + slot.start + "@nexora.invalid",
        "DTSTAMP:" + instant(now),
        "DTSTART:" + instant(slot.start),
        "DTEND:" + instant(slot.end),
        "SUMMARY:" + escapeText(slot.title || "Tadbir"),
        "CLASS:PRIVATE",
        "END:VEVENT",
      );
    }
  }
  return [...lines, "END:VCALENDAR", ""].map(fold).join("\r\n");
}
