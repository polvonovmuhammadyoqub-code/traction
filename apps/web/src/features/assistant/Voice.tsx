import { Modal } from "@/components/ui/Modal";
import { uzVoices, voiceRate } from "@/lib/uzVoice";
import { useState, useRef, useEffect } from "react";
import { Mic, Square, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { useAuthStore } from "@/stores/authStore";
interface Recognition {
  lang: string;
  start(): void;
  abort(): void;
  onresult: (e: {
    results: ArrayLike<ArrayLike<{ transcript: string }>>;
  }) => void;
  onerror: () => void;
  onend: () => void;
}
type Constructor = new () => Recognition;
const speech = window as Window & {
  SpeechRecognition?: Constructor;
  webkitSpeechRecognition?: Constructor;
};
const languages = { uz: "uz-UZ", en: "en-US", ru: "ru-RU" };
export function Microphone({
  append,
  disabled,
}: {
  append: (text: string) => void;
  disabled: boolean;
}) {
  const code = useAuthStore((s) => s.user?.language ?? "uz");
  const [active, setActive] = useState(false);
  const ref = useRef<Recognition | null>(null);
  const agreed = useRef(false);
  const Engine = speech.SpeechRecognition ?? speech.webkitSpeechRecognition;
  useEffect(() => {
    function stop() {
      const session = ref.current;
      ref.current = null;
      session?.abort();
      setActive(false);
    }
    function hide() {
      if (document.hidden) stop();
    }
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      stop();
    };
  }, []);
  function start() {
    if (ref.current) {
      const current = ref.current;
      ref.current = null;
      current.abort();
      setActive(false);
      return;
    }
    if (!Engine) return;
    if (
      !agreed.current &&
      !confirm(
        "Brauzer nutqni matnga aylantirish uchun ovozni o‘z xizmatiga yuborishi mumkin. Davom etilsinmi?",
      )
    )
      return;
    agreed.current = true;
    try {
      window.speechSynthesis?.cancel();
      const session = new Engine();
      ref.current = session;
      session.lang = languages[code];
      session.onresult = (e) => {
        if (ref.current === session && e.results[0]?.[0])
          append(e.results[0][0].transcript);
      };
      session.onerror = () => {
        if (ref.current === session) {
          ref.current = null;
          setActive(false);
          toast.error(
            "Nutq aniqlanmadi. Til va mikrofon ruxsatini tekshiring yoki klaviaturadan foydalaning.",
          );
        }
      };
      session.onend = () => {
        if (ref.current === session) {
          ref.current = null;
          setActive(false);
        }
      };
      session.start();
      setActive(true);
    } catch {
      ref.current = null;
      setActive(false);
      toast.error("Mikrofonni ishga tushirib bo‘lmadi.");
    }
  }
  if (!Engine) return null;
  return (
    <Button
      type="button"
      disabled={disabled && !active}
      variant={active ? "danger" : "ghost"}
      size="icon"
      aria-label={active ? "Tinglashni to‘xtatish" : "Mikrofon"}
      aria-pressed={active}
      onClick={start}
    >
      {active ? <Square size={17} /> : <Mic size={18} />}
    </Button>
  );
}

const voiceKey = "nexora.voice.uz";
const speedKey = "nexora.voice.rate";
function read(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}
let preferred = read(voiceKey) ?? "";
let rate = voiceRate(read(speedKey));
let stopCurrent: (() => void) | undefined;

export function VoiceSettings() {
  const [open, setOpen] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selected, select] = useState(preferred);
  const [speed, changeSpeed] = useState(rate);
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!open || !synth) return;
    const refresh = () => setVoices(uzVoices(synth.getVoices()));
    refresh();
    synth.addEventListener("voiceschanged", refresh);
    return () => synth.removeEventListener("voiceschanged", refresh);
  }, [open]);
  function update(uri: string, next: number) {
    stopCurrent?.();
    preferred = uri;
    rate = next;
    select(uri);
    changeSpeed(next);
    try {
      localStorage.setItem(voiceKey, uri);
      localStorage.setItem(speedKey, String(next));
    } catch {
      toast.error("Tanlov faqat shu sahifada saqlanadi.");
    }
  }
  return (
    <>
      <Button variant="secondary" size="sm" aria-label="Ovoz sozlamalari"
        onClick={() => setOpen(true)}>
        <Volume2 size={17} /><span className="hidden sm:inline">Ovoz</span>
      </Button>
      <Modal open={open} title="O‘zbekcha ovoz" onClose={() => setOpen(false)}>
        {voices.length === 0 ? (
          <p role="status">Brauzer lotin yozuvidagi o‘zbekcha ovozni topmadi. Javoblar matnda qoladi.</p>
        ) : (
          <div className="space-y-5">
            <label className="block">Ovoz
              <select className="mt-2 w-full rounded-xl bg-bg p-3"
                value={voices.some(v => v.voiceURI === selected) ? selected : ""}
                onChange={e => update(e.target.value, speed)}>
                <option value="">Avtomatik · {voices[0].name}</option>
                {voices.map(v => <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} · {v.localService ? "Qurilmada" : "Onlayn"}
                </option>)}
              </select>
            </label>
            <label className="block">Tezlik · {speed.toFixed(2)}×
              <input className="mt-3 w-full" type="range" min="0.75" max="1.25" step="0.05"
                value={speed} onChange={e => update(selected, voiceRate(e.target.value))} />
            </label>
            <p className="text-sm text-text-secondary">Assalomu alaykum! Bugungi rejalaringizni birga ko‘rib chiqamizmi?</p>
            <Speak text="Assalomu alaykum! Bugungi rejalaringizni birga ko‘rib chiqamizmi?" />
          </div>
        )}
      </Modal>
    </>
  );
}

export function Speak({ text }: { text: string }) {
  const [reading, set] = useState(false);
  const utterance = useRef<SpeechSynthesisUtterance | null>(null);
  const synth = window.speechSynthesis;
  useEffect(() => {
    const stop = () => { if (utterance.current) stopCurrent?.(); };
    const hide = () => { if (document.hidden) stop(); };
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      stop();
    };
  }, []);
  if (!synth) return null;
  function play() {
    stopCurrent?.();
    if (reading) return;
    const voices = uzVoices(synth.getVoices());
    const voice = voices.find(v => v.voiceURI === preferred) ?? voices[0];
    if (!voice) {
      toast.error("O‘zbekcha ovoz topilmadi. Ovoz sozlamalarini tekshiring.");
      return;
    }
    if (!voice.localService && !confirm(
      "Onlayn ovoz uchun matn brauzerning nutq xizmatiga yuboriladi. Davom etilsinmi?"
    )) return;
    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = voice.lang;
    speech.voice = voice;
    speech.rate = rate;
    utterance.current = speech;
    const reset = () => {
      if (utterance.current !== speech) return;
      set(false);
      utterance.current = null;
      stopCurrent = undefined;
    };
    stopCurrent = () => { reset(); synth.cancel(); };
    speech.onend = reset;
    speech.onerror = e => {
      if (utterance.current !== speech) return;
      reset();
      if (e.error !== "interrupted" && e.error !== "canceled")
        toast.error("Tanlangan ovozni ijro etib bo‘lmadi.");
    };
    set(true);
    try { synth.speak(speech); } catch {
      reset();
      toast.error("Ovozni ishga tushirib bo‘lmadi.");
    }
  }
  return (
    <Button size="sm" variant="ghost" onClick={play}>
      {reading ? <Square size={14} /> : <Volume2 size={14} />}
      {reading ? "To‘xtatish" : "Tinglash"}
    </Button>
  );
}
