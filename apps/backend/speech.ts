// Normalize only a complete amount before a currency or scale word.
// Leave dates, titles and malformed number sequences alone.
const units = [
  "",
  "bir",
  "ikki",
  "uch",
  "to'rt",
  "besh",
  "olti",
  "yetti",
  "sakkiz",
  "to'qqiz",
];
const tens = [
  "",
  "o'n",
  "yigirma",
  "o'ttiz",
  "qirq",
  "ellik",
  "oltmish",
  "yetmish",
  "sakson",
  "to'qson",
];
function hundreds(words: string[]) {
  let n = 0;
  if (words[0] === "yuz") {
    n = 100;
    words.shift();
  } else if (words[1] === "yuz" && units.indexOf(words[0]) > 0) {
    n = units.indexOf(words.shift()!) * 100;
    words.shift();
  }
  if (tens.indexOf(words[0]) > 0) n += tens.indexOf(words.shift()!) * 10;
  if (units.indexOf(words[0]) > 0) n += units.indexOf(words.shift()!);
  return words.length ? 0 : n;
}
export function spokenAmount(command: string) {
  const m =
    /^((?:(?:bugun|kecha) )?(?:(?:transportga|taksiga|ovqatga|kursga|bozorga|yo'lga) )?)([a-z' ]{1,55}?) (ming|million|so'm|som|uzs|usd|dollar) (.+)$/.exec(
      command,
    );
  if (!m) return command;
  const n = hundreds(m[2].split(" "));
  return n ? m[1] + n + " " + m[3] + " " + m[4] : command;
}
