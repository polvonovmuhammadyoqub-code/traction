import { useState, useRef, useEffect } from "react";
import { Mic, Square, Volume2 } from "lucide-react";
import { LocalRead } from "./LocalRead";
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
  onerror: (e: { error: string }) => void;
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
      window.dispatchEvent(new Event("nexora:stop-read"));
      window.speechSynthesis?.cancel();
      const session = new Engine();
      ref.current = session;
      session.lang = languages[code];
      session.onresult = (e) => {
        if (ref.current === session && e.results[0]?.[0])
          append(e.results[0][0].transcript);
      };
      session.onerror = ({ error }) => {
        if (ref.current === session) {
          ref.current = null;
          setActive(false);
          if (error === "aborted") return;
          const reasons: Record<string,string> = {
            "not-allowed": "Mikrofonga ruxsat berilmagan. Safari sozlamalarini tekshiring.",
            "service-not-allowed": "Brauzer nutq xizmatini cheklagan.",
            "audio-capture": "Mikrofon band yoki mavjud emas.",
            "language-not-supported": "Tanlangan tilni brauzer tanimaydi. Matn kiriting.",
            "no-speech": "Ovoz eshitilmadi. Yaqinroq gapirib qayta urining.",
            network: "Nutq xizmatiga ulanib bo‘lmadi. Internetni tekshiring.",
          };
          toast.error(reasons[error] ?? "Nutqni tanib bo‘lmadi. Matn kiriting.");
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
  if (!Engine) return <span className="text-xs">Matn kiriting</span>;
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

export function Speak({text}: {text:string}) {
  return <LocalRead text={text} />;
}
export function SystemRead({ text }: { text: string }) {
  const [reading, set] = useState(false);
  const utterance = useRef<SpeechSynthesisUtterance | null>(null);
  useEffect(
    () => () => {
      if (utterance.current) {
        utterance.current = null;
        window.speechSynthesis?.cancel();
      }
    },
    [],
  );
  const synth = window.speechSynthesis;
  if (!synth) return null;
  function play() {
    synth.cancel();
    if (reading) {
      set(false);
      utterance.current = null;
      return;
    }
    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = "uz-UZ";
    const voice = synth
      .getVoices()
      .find((v) => v.localService && v.lang.startsWith("uz"));
    if (voice) speech.voice = voice;
    else if (
      !confirm(
        "Mahalliy o‘zbekcha ovoz topilmadi. Brauzer tashqi nutq xizmatidan foydalanishi mumkin. O‘qilsinmi?",
      )
    )
      return;
    utterance.current = speech;
    const reset = () => {
      if (utterance.current === speech) {
        set(false);
        utterance.current = null;
      }
    };
    speech.onend = reset;
    speech.onerror = (e) => {
      reset();
      if (e.error !== "interrupted" && e.error !== "canceled")
        toast.error("Ushbu qurilmada ovoz mavjud emas.");
    };
    set(true);
    synth.speak(speech);
  }
  return (
    <Button size="sm" variant="ghost" onClick={play}>
      {reading ? <Square size={14} /> : <Volume2 size={14} />}
      {reading ? "To‘xtatish" : "Tinglash"}
    </Button>
  );
}
