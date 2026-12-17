type Voice = Pick<SpeechSynthesisVoice, "lang" | "name" | "voiceURI" | "localService">;

function rank(voice: Voice) {
  const name = voice.name + " " + voice.voiceURI;
  if (/sardor/i.test(name)) return 0;
  if (/madina/i.test(name)) return 1;
  if (/neural|natural|premium|enhanced/i.test(name)) return 2;
  return 3;
}

export function uzVoices<T extends Voice>(voices: T[]) {
  return voices
    .filter(v => /^uz(?:[-_]|$)/i.test(v.lang) && !/[-_]cyrl/i.test(v.lang))
    .sort((a, b) => rank(a) - rank(b) || Number(b.localService) - Number(a.localService));
}

export function voiceRate(value: string | null) {
  const n = Number(value);
  return n >= 0.75 && n <= 1.25 ? n : 0.95;
}
