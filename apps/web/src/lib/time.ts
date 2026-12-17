import { DateTime } from "luxon";
export const dateIn = (zone: string) =>
  DateTime.now().setZone(zone).toISODate()!;
export function localInput(utc: string, zone: string) {
  return DateTime.fromISO(utc, { zone }).toFormat("yyyy-MM-dd'T'HH:mm");
}
export function toUTC(value: string, zone: string) {
  const result = DateTime.fromISO(value, { zone });
  if (
    !result.isValid ||
    result.toFormat("yyyy-MM-dd'T'HH:mm") !== value.slice(0, 16) ||
    result.getPossibleOffsets().length !== 1
  )
    throw new Error("Bu vaqt mintaqasida soat o‘zgaradi. Boshqa vaqt tanlang.");
  return result.toUTC().toISO()!;
}
export function timeLabel(utc: string | number, zone: string) {
  const date =
    typeof utc === "number"
      ? DateTime.fromMillis(utc, { zone })
      : DateTime.fromISO(utc, { zone });
  return date.toFormat("dd.MM.yyyy · HH:mm");
}
const weekdays = [
  "Dushanba",
  "Seshanba",
  "Chorshanba",
  "Payshanba",
  "Juma",
  "Shanba",
  "Yakshanba",
];
const months = [
  "yanvar",
  "fevral",
  "mart",
  "aprel",
  "may",
  "iyun",
  "iyul",
  "avgust",
  "sentabr",
  "oktabr",
  "noyabr",
  "dekabr",
];
export function dayLabel(value: DateTime, locale: string) {
  if (locale.startsWith("uz"))
    return (
      weekdays[value.weekday - 1] +
      ", " +
      value.day +
      "-" +
      months[value.month - 1]
    );
  return value.setLocale(locale).toFormat("cccc, dd MMMM");
}
