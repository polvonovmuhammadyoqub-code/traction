import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { CalendarDays, Copy, Smartphone, Plug } from "lucide-react";
import { toast } from "sonner";
import { Card, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

export function IntegrationsPage() {
  const { t } = useTranslation();
  const shortcut = new URL("/assistant", window.location.origin).href;
  const secure = location.protocol === "https:";
  const speech =
    "SpeechRecognition" in window || "webkitSpeechRecognition" in window;
  async function copy() {
    try {
      await navigator.clipboard.writeText(shortcut);
      toast.success("Agent manzili nusxalandi");
    } catch {
      toast.error("Manzilni tanlab, nusxalang.");
    }
  }

  return (
    <section className="space-y-5">
      <h2 className="text-xl font-bold">{t("nav.integrations")}</h2>
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <Card className="space-y-4 text-sm">
          <CardHeader>
            <CardTitle>
              <Smartphone className="mr-2 inline text-accent" size={20} />
              Polvonovvs Agent · iPhone
            </CardTitle>
          </CardHeader>
          <p className="text-text-secondary">
            NEXORA’ni bosh ekrandan yoki telefon orqasiga ikki marta tegib
            oching. iPhone 13 Pro yon tugmasi Siri uchun qoladi.
          </p>
          {secure ? (
            <div className="flex flex-wrap items-center gap-2">
              <input
                readOnly
                aria-label="Agent manzili"
                onFocus={(e) => e.target.select()}
                className="min-w-0 flex-1 rounded-lg border border-border bg-bg p-2"
                value={shortcut}
              />
              <Button size="sm" onClick={copy}>
                <Copy size={14} />
                Nusxalash
              </Button>
            </div>
          ) : (
            <p className="text-warning">
              Telefondan ulanish uchun avval shaxsiy HTTPS manzil kerak.
              Kompyuterdagi localhost havolasi telefonda ishlamaydi.
            </p>
          )}
          <ol className="list-decimal space-y-2 pl-5 leading-6">
            <li>
              Safari’da shaxsiy manzilingizni oching. Share → Add to Home Screen
              orqali bosh ekranga qo‘shing.
            </li>
            <li>
              Shortcuts’da Open URLs amalini yarating. Agent manzilini kiriting
              va “Polvonovvs Agent” nomi bilan saqlang.
            </li>
            <li>
              Settings → Accessibility → Touch → Back Tap → Double Tap orqali
              shu yorliqni tanlang.
            </li>
          </ol>
          <p className="text-text-secondary">
            Yangi oynada qayta kirish talab qilinadi.{" "}
            {speech
              ? "Nutqni aniqlash brauzer va tilga bog‘liq."
              : "Mikrofon tugmasi chiqmasa, klaviatura diktovkasidan foydalaning."}
          </p>
          <Link
            className="font-medium text-accent-secondary underline"
            to="/assistant"
          >
            Agentni ochish
          </Link>
        </Card>
        <div className="space-y-4">
          <Card className="space-y-3 text-sm">
            <CardTitle>
              <CalendarDays className="mr-2 inline text-accent" size={20} />
              Apple Calendar va Google Calendar
            </CardTitle>
            <p className="text-text-secondary">
              Taqvimda kun yoki haftani tanlang. “.ics yuklash” faylini taqvim
              ilovasida oching. Bir martalik nusxa olinadi, keyingi o‘zgarishlar
              avtomatik ko‘chmaydi.
            </p>
            <Link
              to="/calendar"
              className="font-medium text-accent-secondary underline"
            >
              Taqvimga o‘tish
            </Link>
          </Card>
          <Card className="space-y-3 text-sm">
            <CardHeader>
              <CardTitle>
                <Plug size={18} className="mr-2 inline" />
                Telegram va GitHub
              </CardTitle>
              <Badge>Ulanmagan</Badge>
            </CardHeader>
            <p className="text-text-secondary">
              Agent tashqi hisobga kirmaydi. Xabarlarni o‘qish yoki yuborish
              yoqilmagan.
            </p>
          </Card>
        </div>
      </div>
    </section>
  );
}
