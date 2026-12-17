import { Camera } from "../assistant/Camera";
import { Camera as CameraIcon } from "lucide-react";
import { useState } from "react";
import { DateTime } from "luxon";
import {
  Activity,
  Apple,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Droplets,
  HeartPulse,
  PenLine,
  Plus,
  Sparkles,
  Trash2,
  UserRound,
  Utensils,
} from "lucide-react";
import { type Item } from "@shared/index";
import { kcal, summarize, type HealthKey } from "@shared/health";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { useAuthStore } from "@/stores/authStore";
import { useLive, useWrite } from "@/hooks/useLive";
import { recordsApi } from "@/services/api";
import { dateIn, dayLabel } from "@/lib/time";
import { Microphone } from "../assistant/Voice";
import { HealthEditor, pretty, type HealthDraft } from "./HealthEditor";
import { HealthProfile } from "./HealthProfile";
import { dailySummary } from "./analyze";

const example =
  "Bugun ikkita tuxum va bir bo‘lak non yedim, yarim soat yugurdim.";
const actions: [HealthKey, string, typeof Apple][] = [
  ["egg", "Ovqat", Utensils],
  ["water", "Suv", Droplets],
  ["run", "Harakat", Activity],
];
async function getRecords(date: string) {
  const rows: Item<"health">[] = [];
  for (let page = 1; ; page++) {
    const result = await recordsApi.list("health", {
      from: date,
      to: date,
      limit: 100,
      page,
    });
    rows.push(...result);
    if (result.length < 100) return rows;
  }
}

export default function HealthPage() {
  const { user, isDemoMode } = useAuthStore();
  const zone = user?.timezone ?? "Asia/Tashkent";
  const today = dateIn(zone);
  const [date, setDate] = useState(today);
  const [text, setText] = useState("");
  const [camera, setCamera] = useState(false);
  const [draft, edit] = useState<HealthDraft>();
  const [profile, openProfile] = useState(false);
  const [shown, show] = useState(true);
  const day = DateTime.fromISO(date, { zone });
  const records = useLive("health/" + date, () => getRecords(date));
  const write = useWrite();
  const rows = records.data ?? [];
  const lines = rows.flatMap((r) => r.data.items);
  const stats = summarize(lines);
  const ready = !!records.data && !records.isError;
  if (isDemoMode) return <p>Health kundaligi uchun hisobingizga kiring.</p>;
  function changeDate(next: string) {
    if (next && next <= today) setDate(next);
  }
  return (
    <section className="mx-auto max-w-5xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-3 items-center">
          <div className="rounded-2xl bg-teal-400/15 p-3 text-teal-500">
            <HeartPulse />
          </div>
          <div>
            <h2 className="text-xl font-bold">Health</h2>
            <p className="text-sm text-text-secondary">{dayLabel(day, "uz")}</p>
          </div>
        </div>
        <Button variant="secondary" onClick={() => openProfile(true)}>
          <UserRound size={15} />
          Profil
        </Button>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <Button
            size="icon"
            aria-label="Oldingi kun"
            variant="ghost"
            onClick={() => changeDate(day.minus({ days: 1 }).toISODate()!)}
          >
            <ChevronLeft size={17} />
          </Button>
          <input
            className="min-w-0 rounded-xl border border-border bg-surface p-2 text-sm"
            aria-label="Kundalik sanasi"
            type="date"
            max={today}
            value={date}
            onChange={(e) => changeDate(e.target.value)}
          />
          <Button
            size="icon"
            aria-label="Keyingi kun"
            variant="ghost"
            disabled={date >= today}
            onClick={() => changeDate(day.plus({ days: 1 }).toISODate()!)}
          >
            <ChevronRight size={17} />
          </Button>
        </div>
        {date !== today && (
          <Button size="sm" variant="secondary" onClick={() => setDate(today)}>
            Bugun
          </Button>
        )}
        <Button
          size="sm"
          variant="ghost"
          aria-pressed={!shown}
          onClick={() => show(!shown)}
        >
          {shown ? "Kkalni yashirish" : "Kkalni ko‘rsatish"}
        </Button>
      </div>
      {records.isError ? (
        <Button onClick={() => records.refetch()}>Qayta yuklash</Button>
      ) : !ready ? (
        <p role="status">Yuklanmoqda…</p>
      ) : (
        <>
          <div
            className={
              "grid grid-cols-2 gap-3 " + (shown ? "sm:grid-cols-3" : "")
            }
          >
            {shown && (
              <Card className="col-span-2 sm:col-span-1 p-4">
                <div className="flex items-center gap-2 text-sm text-text-secondary">
                  <Apple size={17} className="text-orange-500" />
                  Ovqat · taxminiy
                </div>
                <p className="mt-2 font-bold text-xl tabular-nums">
                  {stats.counted ? "≈ " + kcal(stats) : "—"}{" "}
                  <span className="text-sm font-normal text-text-secondary">
                    kkal
                  </span>
                </p>
                {stats.missing > 0 && (
                  <p className="mt-1 text-xs text-text-secondary">
                    Faqat miqdori ma’lum porsiyalar
                  </p>
                )}
              </Card>
            )}
            <Card className="p-4">
              <div className="flex items-center gap-2 text-sm text-text-secondary">
                <Droplets size={17} className="text-sky-500" />
                Suv
              </div>
              <p className="mt-2 font-bold text-xl tabular-nums">
                {stats.water || "—"}{" "}
                <span className="text-sm font-normal text-text-secondary">
                  ml
                </span>
              </p>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-2 text-sm text-text-secondary">
                <Activity size={17} className="text-teal-500" />
                Harakat
              </div>
              <p className="mt-2 font-bold text-xl tabular-nums">
                {stats.minutes || "—"}{" "}
                <span className="text-sm font-normal text-text-secondary">
                  daqiqa
                </span>
              </p>
            </Card>
          </div>
        </>
      )}
      <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
        <Card className="bg-gradient-to-br from-accent/10 to-transparent space-y-3 p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <Sparkles className="text-accent" size={18} />
            <CardTitle>Mahalliy AI bilan qayd</CardTitle>
          </div>
          <Button
            variant="secondary"
            className="w-full"
            onClick={() => setCamera(true)}
          >
            <CameraIcon size={16} />
            Taomni suratga olish
          </Button>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (text.trim()) edit({ date, text: text.trim() });
            }}
          >
            <textarea
              aria-label="Ovqat yoki harakat"
              value={text}
              maxLength={600}
              rows={3}
              placeholder={example}
              onChange={(e) => setText(e.target.value)}
              className="block w-full resize-y rounded-xl border border-border bg-bg p-3 text-sm placeholder:text-text-muted"
            />
            <div className="flex flex-wrap gap-1 items-center">
              <Microphone
                disabled={!!draft}
                append={(v) =>
                  setText((s) => (s + " " + v).trim().slice(0, 600))
                }
              />
              <Button
                size="sm"
                type="button"
                variant="ghost"
                onClick={() => setText(example)}
              >
                Misol
              </Button>
              <Button className="ml-auto" type="submit" disabled={!text.trim()}>
                Tahlil qilish <ArrowRight size={15} />
              </Button>
            </div>
          </form>
          <div className="flex flex-wrap gap-2 pt-3 border-t border-border">
            {actions.map(([id, label, Icon]) => (
              <Button
                key={id}
                size="sm"
                variant="secondary"
                onClick={() => edit({ start: id, date })}
              >
                <Icon size={14} />
                {label}
              </Button>
            ))}
          </div>
        </Card>
        <Card className="space-y-3 p-4 sm:p-5">
          <CardTitle>Kunlik tahlil</CardTitle>
          <p className="text-sm leading-6 text-text-secondary">
            {ready
              ? dailySummary(lines)
              : "Qaydlar yuklangach tahlil ko‘rinadi."}
          </p>
          {ready && stats.groups.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {stats.groups.map((g) => (
                <span
                  key={g}
                  className="rounded-full bg-elevated px-3 py-1 text-xs font-medium"
                >
                  {g}
                </span>
              ))}
            </div>
          )}
          <details className="text-xs leading-5 text-text-secondary">
            <summary className="cursor-pointer font-medium text-text-primary">
              Hisob qanday ishlaydi?
            </summary>
            <p className="mt-2">
              Mahalliy model o‘zbekcha matndan tanish mahsulotlar va
              harakatlarni ajratadi. Porsiya miqdorini siz tasdiqlaysiz. Matn
              tahlili qurilmada bajariladi. Noma’lum taomlar hisobga kirmaydi.
            </p>
            <p className="mt-2">
              Ozuqa qiymatlari USDA FoodData Central bazasidan. Donalar uchun
              namunaviy og‘irlik ishlatiladi. Osh uchun ikki retsept
              taqqoslanadi. Haqiqiy qiymat tayyorlash usuliga bog‘liq.
            </p>
            <p className="mt-2">
              Xulosa faqat yozilgan ma’lumotlarni qamrab oladi. Mashq vaqti
              alohida ko‘rsatiladi. Qaydlar shaxsiy JSON eksportiga kiradi.
            </p>
          </details>
        </Card>
      </div>
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">
          Kunlik qaydlar{ready ? " · " + rows.length : ""}
        </h3>
        <Button variant="ghost" size="sm" onClick={() => edit({ date })}>
          <Plus size={15} />
          Qo‘shish
        </Button>
      </div>
      {ready && !rows.length && (
        <Card className="p-5 text-center text-sm text-text-secondary">
          Bu sana uchun hali qayd yo‘q.
        </Card>
      )}
      {rows.map((r) => (
        <Card className="flex items-start gap-2 justify-between p-4" key={r.id}>
          <div className="min-w-0 space-y-2 text-sm">
            <div className="text-xs text-text-muted">
              Kiritildi ·{" "}
              {DateTime.fromISO(r.createdAt, { zone }).toFormat(
                "dd.MM · HH:mm",
              )}
            </div>
            {r.data.items.map((l, i) => (
              <p key={i}>{pretty(l, shown)}</p>
            ))}
            {r.data.note && (
              <p className="text-text-secondary whitespace-pre-wrap [overflow-wrap:anywhere]">
                {r.data.note}
              </p>
            )}
          </div>
          <div className="flex shrink-0">
            <Button
              aria-label="Qaydni tahrirlash"
              size="icon"
              variant="ghost"
              onClick={() => edit({ record: r })}
            >
              <PenLine size={15} />
            </Button>
            <Button
              aria-label="Qaydni o‘chirish"
              size="icon"
              variant="ghost"
              disabled={write.isPending}
              onClick={() => {
                if (confirm("Bu qayd kundalikdan o‘chirilsinmi?"))
                  write.mutate(() => recordsApi.remove("health", r.id));
              }}
            >
              <Trash2 size={15} />
            </Button>
          </div>
        </Card>
      ))}
      {camera && (
        <Camera
          food
          close={() => setCamera(false)}
          choose={(start) => {
            setCamera(false);
            edit({ start, date });
          }}
        />
      )}
      {profile && <HealthProfile close={() => openProfile(false)} />}
      {draft && (
        <HealthEditor
          showEnergy={shown}
          draft={draft}
          close={() => edit(undefined)}
          saved={(d) => {
            if (draft.text) setText("");
            setDate(d);
            edit(undefined);
          }}
        />
      )}
    </section>
  );
}
