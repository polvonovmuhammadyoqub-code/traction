import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Download } from "lucide-react";
import { useLive, useCollection } from "@/hooks/useLive";
import { reportsApi } from "@/services/api";
import { useAuthStore } from "@/stores/authStore";
import { useUIStore } from "@/stores/uiStore";
import { formatMoney } from "@/lib/utils";
import { dateIn } from "@/lib/time";
import { download } from "@/lib/download";
import { Card, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { periods } from "../records/definitions";

export function AnalyticsPage() {
  const { t } = useTranslation();
  const { user, isDemoMode } = useAuthStore();
  const hidden = useUIStore((s) => s.hideBalances);
  const [period, choose] = useState<keyof typeof periods>("month");
  const [date, setDate] = useState(() =>
    dateIn(user?.timezone ?? "Asia/Tashkent"),
  );
  const [projectId, setProject] = useState("");
  const projects = useCollection("projects"),
    budgets = useCollection("budgets");
  const report = useLive(
    ["stats", period, date, projectId, user?.timezone].join("/"),
    () => reportsApi.get({ period, date, projectId }),
  );
  if (isDemoMode) return <p>Hisobot uchun tizimga kiring.</p>;
  const result = report.data;
  const metrics = result?.metrics;
  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{t("nav.analytics")}</h2>
        <Button
          variant="secondary"
          disabled={!result || hidden}
          onClick={() =>
            result &&
            download(
              new Blob([JSON.stringify(result, null, 2)], {
                type: "application/json",
              }),
              "nexora-" + date + ".json",
            )
          }
        >
          <Download size={16} />
          JSON
        </Button>
      </header>
      <div className="editor flex flex-wrap gap-3">
        <select
          aria-label="Davr"
          value={period}
          onChange={(e) => choose(e.target.value as keyof typeof periods)}
        >
          {Object.entries(periods).map(([k, v]) => (
            <option value={k} key={k}>
              {v}
            </option>
          ))}
        </select>
        <input
          aria-label="Sana"
          type="date"
          value={date}
          onChange={(e) => {
            if (e.target.value) setDate(e.target.value);
          }}
        />
        <select
          aria-label="Loyiha"
          value={projectId}
          onChange={(e) => setProject(e.target.value)}
        >
          <option value="">Barcha loyihalar</option>
          {projects.data?.map((r) => (
            <option value={r.id} key={r.id}>
              {r.data.title}
            </option>
          ))}
        </select>
      </div>
      {report.isError || projects.isError || budgets.isError ? (
        <Button
          onClick={() => {
            report.refetch();
            projects.refetch();
            budgets.refetch();
          }}
        >
          {t("common.retry")}
        </Button>
      ) : result && metrics ? (
        <>
          <p className="text-sm text-text-secondary">
            {result.start} — {result.end}
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            {result.totals.map((row) => {
              const max = Math.max(1, Number(row.income), Number(row.expense));
              return (
                <Card className="space-y-3" key={row.currency}>
                  <CardTitle>
                    {row.currency} ·{" "}
                    {formatMoney(row.net, row.currency, hidden)}
                  </CardTitle>
                  {(["income", "expense"] as const).map((type) => (
                    <div key={type} className="space-y-2">
                      <p className="flex flex-wrap justify-between text-sm">
                        {type === "income" ? "Kirim" : "Xarajat"}{" "}
                        <strong>
                          {formatMoney(row[type], row.currency, hidden)}
                        </strong>
                      </p>
                      {!hidden && (
                        <div className="h-2 overflow-hidden rounded-full bg-elevated">
                          <div
                            className={
                              type === "income"
                                ? "h-full bg-success"
                                : "h-full bg-danger"
                            }
                            style={{
                              width: (100 * Number(row[type])) / max + "%",
                            }}
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </Card>
              );
            })}
          </div>
          <h3 className="font-semibold">Hozirgi holat</h3>
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              [
                "Bajarilgan vazifalar",
                metrics.completed + " / " + metrics.tasks,
              ],
              ["Mijozlar", metrics.customers],
              [
                "Maqsadlar va bosqichlar",
                metrics.goals +
                  " · " +
                  Math.round(metrics.averageProgress) +
                  "%",
              ],
            ].map(([label, value]) => (
              <Card key={label}>
                <CardTitle>{label}</CardTitle>
                <p className="mt-2 text-2xl">{value}</p>
              </Card>
            ))}
          </div>
          {result.budgets.length > 0 && (
            <Card>
              <CardTitle>Oylik byudjet qoldig‘i · {date.slice(0, 7)}</CardTitle>
              {result.budgets.map((b) => (
                <p
                  className="flex flex-wrap justify-between border-t border-border py-3"
                  key={b.budgetId}
                >
                  {budgets.data?.find((r) => r.id === b.budgetId)?.data.title}
                  <strong>
                    {formatMoney(b.remaining, b.currency, hidden)}
                  </strong>
                </p>
              ))}
            </Card>
          )}
        </>
      ) : (
        <p>{t("common.loading")}</p>
      )}
    </section>
  );
}
