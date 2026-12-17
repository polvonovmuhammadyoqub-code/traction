import { expect, it } from "vitest";
import { uzVoices, voiceRate } from "../lib/uzVoice";

const voice = (name: string, lang = "uz-UZ", localService = true) =>
  ({ name, voiceURI: name, localService, lang });

it("prefers Sardor and Madina, retaining other Uzbek options", () => {
  const voices = [voice("Local", "uz"), voice("Madina", "uz_UZ"), voice("SardorNeural", "uz-UZ", false)];
  expect(uzVoices(voices).map(v => v.name)).toEqual(["SardorNeural", "Madina", "Local"]);
  expect(voices[0].name).toBe("Local");
});
it("never substitutes a foreign or Cyrillic-only voice", () => {
  expect(uzVoices([voice("Sardor", "ru"), voice("Default", "en-US"), voice("Other", "uz-Cyrl")])).toEqual([]);
});
it("limits playback speed and ignores invalid saved values", () => {
  expect(voiceRate(null)).toBe(0.95);
  expect(voiceRate("fast")).toBe(0.95);
  expect(voiceRate("2")).toBe(0.95);
  expect(voiceRate("1.1")).toBe(1.1);
});
