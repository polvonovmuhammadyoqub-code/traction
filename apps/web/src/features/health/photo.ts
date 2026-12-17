import type { HealthKey } from "@shared/health";

// Only offer a match for an actual catalog equivalent, never the closest
// supported label of an unrelated image.
const supported: Partial<Record<number, HealthKey>> = {
  930: "bread",
  943: "cucumber",
  948: "apple",
  949: "strawberry",
  950: "orange",
  954: "banana",
};
export function suggestion(scores: Float32Array) {
  if (scores.length !== 1000) return;
  let best = -1,
    first = 0,
    second = 0;
  scores.forEach((score, i) => {
    if (score > first) {
      second = first;
      first = score;
      best = i;
    } else if (score > second) second = score;
  });
  if (first >= 0.25 && first >= 2 * second) return supported[best];
}
export function foodPhotoRequest(text: string) {
  if (
    /\b(?:vazifa|qayd|eslatma|uchrashuv|ochma|ochmang|kerakmas|yop)\b/i.test(
      text,
    )
  )
    return false;
  return (
    /\b(?:kamera\w*|surat\w*|rasm\w*|foto\w*)\b/i.test(text) &&
    /\b(?:taom\w*|ovqat\w*|osh|palov|kalori\w*|callori\w*|kkal|mahsulot\w*)\b/i.test(
      text,
    )
  );
}
