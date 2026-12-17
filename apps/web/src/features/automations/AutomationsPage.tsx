import { useEffect } from "react";
import { Bell, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLive, useWrite } from "@/hooks/useLive";
import { useAuthStore } from "@/stores/authStore";
import { useUIStore } from "@/stores/uiStore";
import { apiRequest } from "@/services/api";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { timeLabel } from "@/lib/time";
import { formatMoney } from "@/lib/utils";
import type { Report, Schedule } from "@shared/index";
import { Section } from "../records/Records";

type Notice = {
  id: string;
  createdAt: string;
  data: {
    title: string;
    result:
      | string[]
      | (Partial<Report & Schedule> & {
          reminder?: string;
          transactionId?: string;
        });
  };
};
function Inbox() {
  const { t } = useTranslation();
  const notices = useLive("notifications", () =>
    apiRequest<Notice[]>("/records/notifications?limit=100"),
  );
  const { user, isDemoMode } = useAuthStore();
  const zone = user?.timezone ?? "Asia/Tashkent";
  const hidden = useUIStore((s) => s.hideBalances);
  const write = useWrite();
  const { refetch } = notices;
  useEffect(() => {
    if (!user || isDemoMode) return;
    const timer = setInterval(() => {
      if (!document.hidden) refetch();
    }, 60000);
    return () => clearInterval(timer);
  }, [refetch, user, isDemoMode]);
  if (isDemoMode) return null;
  return (
    <Card className="space-y-3">
      <h3 className="flex items-center gap-2 font-semibold">
        <Bell size={17} />
        {t("topbar.notifications")}
      </h3>
      {notices.isError ? (
        <Button onClick={() => refetch()}>{t("common.retry")}</Button>
      ) : !notices.data ? (
        t("common.loading")
      ) : !notices.data.length ? (
        t("topbar.noNotifications")
      ) : null}
      {notices.data?.map(({ id, createdAt, data: { title, result } }) => (
        <article
          key={id}
          className="flex items-start justify-between gap-3 border-t border-border pt-3"
        >
          <div className="min-w-0 space-y-1 text-sm">
            <strong className="break-words">{title}</strong>
            <p className="text-xs text-text-muted">
              {timeLabel(createdAt, zone)}
            </p>
            {Array.isArray(result) ? (
              <p>Muddati kelgan yozuvlar · {result.length}</p>
            ) : (
              <>
                {result.reminder && (
                  <p>Eslatma · {timeLabel(result.reminder, zone)}</p>
                )}
                {result.transactionId && <p>Xarajat qayd etildi.</p>}
                {result.slots?.map((s) => (
                  <p key={s.id}>
                    {timeLabel(s.start, zone)} · {s.title}
                  </p>
                ))}
                {result.totals?.map((total) => (
                  <p key={total.currency}>
                    Kirim {formatMoney(total.income, total.currency, hidden)} ·
                    Xarajat {formatMoney(total.expense, total.currency, hidden)}
                  </p>
                ))}
              </>
            )}
          </div>
          <Button
            disabled={write.isPending}
            variant="ghost"
            size="icon"
            aria-label={t("common.delete")}
            onClick={() => {
              if (confirm("Bildirishnoma o‘chirilsinmi?"))
                write.mutate(() =>
                  apiRequest("/records/notifications/" + id, {
                    method: "DELETE",
                  }),
                );
            }}
          >
            <Trash2 size={15} />
          </Button>
        </article>
      ))}
    </Card>
  );
}

export function AutomationsPage() {
  return (
    <Section
      page="automations"
      kinds={["jobs"]}
      hint="Jadvalni yarating. Hisobotlar shu sahifaga keladi, ro‘yxat har daqiqada yangilanadi."
    >
      <Inbox />
    </Section>
  );
}
