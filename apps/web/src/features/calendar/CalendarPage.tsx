import { calendarFile } from "@/lib/ical";
import { download } from "@/lib/download";
import { useState } from "react";
import { DateTime } from "luxon";
import { useTranslation } from "react-i18next";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock3,
  Pencil,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader, CardTitle } from "@/components/ui/Card";
import { useAuthStore } from "@/stores/authStore";
import { useLive, useCollection, useWrite } from "@/hooks/useLive";
import { recordsApi, scheduleApi } from "@/services/api";
import { dayLabel, dateIn } from "@/lib/time";
import { Editor } from "../records/Editor";
import { definitions, type Collection } from "../records/definitions";
import { Records } from "../records/Records";

export function CalendarPage() {
  const { t, i18n } = useTranslation();
  const { user, isDemoMode } = useAuthStore();
  const zone = user?.timezone ?? "Asia/Tashkent";
  const [date, setDate] = useState(() => dateIn(zone));
  const [mode, setMode] = useState<"day" | "week" | "all">("day");
  const [editing, edit] = useState<string>();
  const [slot, setSlot] = useState<string>();
  const selected = DateTime.fromISO(date, { zone }).setLocale(i18n.language);
  const first = mode === "week" ? selected.startOf("week") : selected;
  const events = useCollection("events");
  const write = useWrite();
  const agenda = useLive(
    "agenda-" + zone + mode + first.toISODate(),
    async () => {
      const days = Array.from(
        { length: mode === "all" ? 0 : mode === "day" ? 1 : 7 },
        (_, n) => first.plus({ days: n }).toISODate()!,
      );
      return Promise.all(
        days.map(async (day) => ({ day, ...(await scheduleApi.get(day)) })),
      );
    },
  );
  if (isDemoMode)
    return <p>Taqvimdan foydalanish uchun hisobingizga kiring.</p>;
  const shift = (n: number) =>
    setDate(selected.plus({ days: mode === "week" ? 7 * n : n }).toISODate()!);
  const chosen = events.data?.find((row) => row.id === editing);
  const clock = (ts: number) =>
    DateTime.fromMillis(ts, { zone }).toFormat("HH:mm");
  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">{t("nav.calendar")}</h2>
          <p className="text-xs text-text-secondary">{zone}</p>
        </div>
        {mode !== "all" && (
          <Button onClick={() => setSlot(date)}>
            <Plus size={16} />
            Tadbir
          </Button>
        )}
      </header>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1">
          {(["day", "week", "all"] as const).map((v) => (
            <Button
              key={v}
              size="sm"
              variant={v === mode ? "primary" : "secondary"}
              onClick={() => setMode(v)}
            >
              {{ day: "Kun", week: "Hafta", all: "Barcha tadbirlar" }[v]}
            </Button>
          ))}
        </div>
        {mode !== "all" && (
          <div className="flex items-center gap-1">
            <Button
              size="icon"
              variant="ghost"
              aria-label={t("common.back")}
              onClick={() => shift(-1)}
            >
              <ChevronLeft size={17} />
            </Button>
            <input
              type="date"
              className="rounded-lg bg-surface p-2"
              aria-label="Sana"
              value={date}
              onChange={(e) => {
                if (e.target.value) setDate(e.target.value);
              }}
            />
            <Button
              size="icon"
              variant="ghost"
              aria-label={t("common.next")}
              onClick={() => shift(1)}
            >
              <ChevronRight size={17} />
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setDate(dateIn(zone))}
            >
              Bugun
            </Button>
          </div>
        )}
      </div>
      {mode !== "all" && agenda.data?.some((day) => day.slots.length > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-text-secondary">
          <span>
            Ko‘rsatilgan vaqtlar va tadbir nomlari faylga yoziladi. Nusxani
            shaxsiy saqlang.
          </span>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              if (agenda.data)
                download(
                  new Blob([calendarFile(agenda.data)], {
                    type: "text/calendar;charset=utf-8",
                  }),
                  "nexora-" + first.toISODate() + ".ics",
                );
            }}
          >
            .ics yuklash
          </Button>
        </div>
      )}
      {mode === "all" ? (
        <Records kind="events" />
      ) : agenda.isError || events.isError ? (
        <Button
          onClick={() => {
            agenda.refetch();
            events.refetch();
          }}
        >
          {t("common.retry")}
        </Button>
      ) : !agenda.data ? (
        <p>{t("common.loading")}</p>
      ) : (
        <div
          className={
            mode === "week" ? "grid gap-3 md:grid-cols-2 xl:grid-cols-3" : ""
          }
        >
          {agenda.data.map(
            ({ day, slots, conflicts, free, availableMinutes }) => (
              <Card key={day}>
                <CardHeader>
                  <CardTitle>
                    {dayLabel(DateTime.fromISO(day, { zone }), i18n.language)}
                  </CardTitle>
                  <Button
                    variant="secondary"
                    size="icon"
                    aria-label={day + " yangi tadbir"}
                    onClick={() => setSlot(day)}
                  >
                    <Plus size={16} />
                  </Button>
                </CardHeader>
                {!slots.length && (
                  <p className="py-3 text-sm text-text-secondary">
                    Rejalashtirilgan ishlar yo‘q.
                  </p>
                )}
                {slots.map((s) => {
                  const collision = conflicts.some((ids) => ids.includes(s.id));
                  const type = definitions[s.kind as Collection]?.name;
                  return (
                    <div
                      key={s.id}
                      className="flex flex-wrap items-center justify-between gap-2 border-t border-border py-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-mono text-accent-secondary">
                          {clock(s.start)} – {clock(s.end)} · {type}
                        </p>
                        <p className="my-1 break-words font-medium">
                          {s.title}
                        </p>
                        {collision && (
                          <Badge variant="warning">Vaqtlar ustma-ust</Badge>
                        )}
                      </div>
                      {s.kind === "events" && (
                        <div className="flex gap-1">
                          <Button
                            disabled={!events.data}
                            variant="ghost"
                            size="icon"
                            aria-label={t("common.edit")}
                            onClick={() => edit(s.id)}
                          >
                            <Pencil size={15} />
                          </Button>
                          <Button
                            disabled={write.isPending}
                            variant="ghost"
                            size="icon"
                            aria-label={t("common.delete")}
                            onClick={() => {
                              if (
                                confirm(
                                  "Tadbir va uning takrorlari o‘chirilsinmi?",
                                )
                              )
                                write.mutate(() =>
                                  recordsApi.remove("events", s.id),
                                );
                            }}
                          >
                            <Trash2 size={15} />
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                })}
                <details className="border-t border-border pt-3 text-sm text-text-secondary">
                  <summary className="cursor-pointer">
                    <Clock3 size={15} className="mr-2 inline" />
                    Bo‘sh vaqt · {Math.floor(availableMinutes / 60)} soat{" "}
                    {availableMinutes % 60} daqiqa
                  </summary>
                  {free.map((f) => (
                    <p className="mt-2 font-mono" key={f.start}>
                      {clock(Date.parse(f.start))} – {clock(Date.parse(f.end))}
                    </p>
                  ))}
                </details>
              </Card>
            ),
          )}
        </div>
      )}
      {(chosen || slot) && (
        <Editor
          kind="events"
          row={chosen}
          preset={
            slot ? { start: slot + "T10:00", end: slot + "T11:00" } : undefined
          }
          close={() => {
            edit(undefined);
            setSlot(undefined);
          }}
        />
      )}
    </section>
  );
}
