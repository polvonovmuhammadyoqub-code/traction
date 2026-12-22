import { useCallback, useEffect, useState } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Bell, BellOff, RefreshCw } from "lucide-react";
import { DateTime } from "luxon";
import type { DailyReport } from "@shared/index";
import { Button } from "@/components/ui/Button";
import { useLive, useWrite } from "@/hooks/useLive";
import { cn } from "@/lib/utils";
import { timeLabel } from "@/lib/time";
import { apiRequest } from "@/services/api";
import { useAuthStore } from "@/stores/authStore";
import { type PushState, disablePush, enablePush, pushState } from "./push";

const hints: Partial<Record<PushState, string>> = {
  install:
    "iPhone’da bildirishnoma olish uchun NEXORA’ni Share → Add to Home Screen orqali bosh ekranga qo‘shing va o‘sha yerdan oching.",
  denied:
    "Bildirishnomalar bloklangan. Brauzer yoki telefon sozlamalaridan NEXORA’ga ruxsat bering.",
  unsupported:
    "Bu yerda bildirishnoma ishlamaydi. NEXORA’ni HTTPS manzil yoki shu kompyuterdagi localhost orqali oching.",
};
const day = (date: string) => DateTime.fromISO(date).toFormat("dd.MM.yyyy");

function Notifications() {
  const [state, setState] = useState<PushState>();
  const write = useWrite();
  const check = useCallback(() => {
    pushState().then(setState, () => setState("unsupported"));
  }, []);
  useEffect(check, [check]);
  if (!state) return null;
  if (hints[state])
    return (
      <p className="max-w-[60ch] text-sm text-text-secondary">{hints[state]}</p>
    );
  const on = state === "on";
  return (
    <Button
      variant={on ? "outline" : "primary"}
      disabled={write.isPending}
      onClick={() =>
        write.mutate(on ? disablePush : enablePush, { onSettled: check })
      }
    >
      {on ? <BellOff size={16} /> : <Bell size={16} />}
      {on ? "Bildirishnomani o‘chirish" : "Bildirishnomani yoqish"}
    </Button>
  );
}

export default function ReportsPage() {
  const { user, isDemoMode } = useAuthStore();
  const zone = user?.timezone ?? "Asia/Tashkent";
  const [chosen, choose] = useState<string>();
  const write = useWrite();
  const reports = useLive("dailyReports", () =>
    apiRequest<DailyReport[]>("/records/dailyReports?limit=60"),
  );
  if (isDemoMode) return <p>Hisobot uchun tizimga kiring.</p>;
  const list = [...(reports.data ?? [])].sort((a, b) =>
    b.data.date.localeCompare(a.data.date),
  );
  const current = list.find((r) => r.id === chosen) ?? list[0];
  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-bold">Hisobotlar</h2>
          <p className="text-sm text-text-secondary">
            Traction har kuni soat 20:00 da kun hisobotini yozadi.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            disabled={write.isPending}
            onClick={() =>
              write.mutate(
                () =>
                  apiRequest("/daily-report", {
                    method: "POST",
                    timeoutMs: 60_000,
                  }),
                { onSuccess: () => choose(undefined) },
              )
            }
          >
            <RefreshCw
              size={16}
              className={cn(write.isPending && "animate-spin")}
            />
            Hozir tuzish
          </Button>
          <Notifications />
        </div>
      </header>
      {reports.isError ? (
        <Button onClick={() => reports.refetch()}>Qayta yuklash</Button>
      ) : reports.isLoading ? (
        <p className="text-sm text-text-secondary">Yuklanmoqda…</p>
      ) : !current ? (
        <p className="py-6 text-sm text-text-secondary">
          Hali hisobot yo‘q. Birinchisi bugun 20:00 da keladi yoki uni hozir
          tuzishingiz mumkin.
        </p>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[180px_minmax(0,1fr)]">
          <nav
            aria-label="Hisobot sanalari"
            className="flex gap-1 overflow-x-auto lg:max-h-[70dvh] lg:flex-col lg:overflow-y-auto"
          >
            {list.map((r) => (
              <button
                key={r.id}
                type="button"
                aria-current={r.id === current.id ? "date" : undefined}
                onClick={() => choose(r.id)}
                className={cn(
                  "shrink-0 rounded-lg px-3 py-2 text-left text-sm tabular-nums",
                  r.id === current.id
                    ? "bg-accent/15 font-semibold text-accent"
                    : "text-text-secondary hover:bg-elevated",
                )}
              >
                {day(r.data.date)}
              </button>
            ))}
          </nav>
          <article className="max-w-[70ch] space-y-3 break-words leading-7 [&_a]:underline [&_code]:font-mono [&_code]:text-sm [&_h2]:pt-3 [&_h2]:text-base [&_h2]:font-semibold [&_ol]:list-decimal [&_ol]:pl-5 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-elevated [&_pre]:p-3 [&_ul]:list-disc [&_ul]:pl-5">
            {/* Remote images could report when the text is read. */}
            <Markdown remarkPlugins={[remarkGfm]} disallowedElements={["img"]}>
              {current.data.text}
            </Markdown>
            <p className="pt-3 text-xs text-text-secondary">
              {timeLabel(current.updatedAt, zone)}
              {current.data.source === "local" &&
                ". Gemini javob bermadi yoki ulanmagan, shuning uchun faqat raqamlar"}
              {!current.data.codeReviewed &&
                ". Kod tahlili yo‘q: agentlar ofisi kompyuterda yoqilmagan edi."}
            </p>
          </article>
        </div>
      )}
    </section>
  );
}
