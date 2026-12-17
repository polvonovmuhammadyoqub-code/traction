import { expect, it } from "vitest";
import { foodPhotoRequest, suggestion } from "../features/health/photo";
it("only proposes supported classes with a clear lead", () => {
  const scores = new Float32Array(1000);
  scores[954] = 0.1;
  expect(suggestion(scores)).toBeUndefined();
  scores[954] = 0.8;
  expect(suggestion(scores)).toBe("banana");
  scores[954] = 0.45;
  scores[950] = 0.43;
  expect(suggestion(scores)).toBeUndefined();
  scores[954] = 0.18;
  scores[950] = 0;
  scores[923] = 0.82;
  expect(suggestion(scores)).toBeUndefined();
});
it("keeps normal food logs and planning separate from the food camera", () => {
  expect(foodPhotoRequest("Kamera orqali ovqat kaloriyasini hisobla")).toBe(
    true,
  );
  expect(foodPhotoRequest("250 gramm osh yedim")).toBe(false);
  expect(foodPhotoRequest("Vazifa: taomni suratga olish")).toBe(false);
  expect(foodPhotoRequest("Ovqat kamerasini ochma")).toBe(false);
});
