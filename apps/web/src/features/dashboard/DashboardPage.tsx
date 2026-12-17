import { DateTime } from "luxon";
import { dayLabel } from "@/lib/time";
import { useLive, useCollection } from "@/hooks/useLive";
import { reportsApi } from "@/services/api";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Sparkles,
  Send,
  Wallet,
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  Target,
  Clock,
  Eye,
  EyeOff,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { Card, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { useAuthStore } from "@/stores/authStore";
import { useUIStore } from "@/stores/uiStore";
import { formatMoney, getGreetingKey } from "@/lib/utils";

const CASHFLOW_DATA = [
  { name: "Dush", income: 1200000, expense: 450000 },
  { name: "Sesh", income: 850000, expense: 320000 },
  { name: "Chor", income: 2400000, expense: 680000 },
  { name: "Pay", income: 600000, expense: 510000 },
  { name: "Jum", income: 3100000, expense: 890000 },
  { name: "Shan", income: 950000, expense: 410000 },
  { name: "Yak", income: 400000, expense: 290000 },
];

export function DashboardPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, isDemoMode } = useAuthStore();
  const { hideBalances, toggleHideBalances } = useUIStore();
  const [command, setCommand] = useState("");

  const now = DateTime.now().setZone(user?.timezone ?? "Asia/Tashkent");
  const greetingKey = getGreetingKey(now.hour);
  const formattedDate = dayLabel(now, user?.language ?? "uz");

  const handleCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!command.trim()) return;
    navigate("/assistant", { state: { command: command.trim() } });
  };

  return (
    <div className="space-y-6">
      {/* Greeting & Smart Command Input */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-text-muted capitalize">
            {formattedDate}
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-text-primary">
            {t(`greetings.${greetingKey}`)}, {user?.name || "Amirbek"}
          </h2>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={toggleHideBalances}
          className="self-start md:self-auto"
        >
          {hideBalances ? (
            <EyeOff className="h-4 w-4" />
          ) : (
            <Eye className="h-4 w-4" />
          )}
          <span>
            {hideBalances ? "Balansni ko‘rsatish" : "Balansni yashirish"}
          </span>
        </Button>
      </div>

      <form onSubmit={handleCommandSubmit} className="relative">
        <div className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-2 pl-4 shadow-sm focus-within:border-accent transition-colors">
          <Sparkles className="h-5 w-5 text-accent shrink-0" />
          <input
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            placeholder={t("dashboard.commandPlaceholder")}
            className="w-full bg-transparent text-sm text-text-primary placeholder:text-text-muted focus:outline-none"
          />
          <Button type="submit" size="sm" disabled={!command.trim()}>
            <Send className="h-3.5 w-3.5" />
          </Button>
        </div>
      </form>

      {import.meta.env.DEV && isDemoMode ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-text-secondary">
                  {t("dashboard.metrics.balance")}
                </span>
                <Wallet className="h-4 w-4 text-accent" />
              </div>
              <p className="mt-2 font-mono text-xl font-bold text-text-primary">
                {formatMoney("18450000", "UZS", hideBalances)}
              </p>
              <p className="mt-1 text-[11px] text-success">
                +12.4% o‘tgan oyga nisbatan
              </p>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-text-secondary">
                  {t("dashboard.metrics.income")}
                </span>
                <TrendingUp className="h-4 w-4 text-success" />
              </div>
              <p className="mt-2 font-mono text-xl font-bold text-text-primary">
                {formatMoney("9500000", "UZS", hideBalances)}
              </p>
              <p className="mt-1 text-[11px] text-text-muted">Joriy oy</p>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-text-secondary">
                  {t("dashboard.metrics.expenses")}
                </span>
                <TrendingDown className="h-4 w-4 text-danger" />
              </div>
              <p className="mt-2 font-mono text-xl font-bold text-text-primary">
                {formatMoney("3550000", "UZS", hideBalances)}
              </p>
              <p className="mt-1 text-[11px] text-text-muted">
                Byudjetning 44% i
              </p>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-text-secondary">
                  {t("dashboard.metrics.tasks")}
                </span>
                <CheckCircle2 className="h-4 w-4 text-accent-secondary" />
              </div>
              <p className="mt-2 font-mono text-xl font-bold text-text-primary">
                78%
              </p>
              <p className="mt-1 text-[11px] text-text-muted">
                14 ta vazifadan 11 tasi
              </p>
            </Card>
          </div>

          {/* Main Widgets Grid */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>
                  {t("dashboard.widgets.financialOverview")}
                </CardTitle>
                <Badge variant="accent">UZS</Badge>
              </CardHeader>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={CASHFLOW_DATA}>
                    <defs>
                      <linearGradient
                        id="incomeGrad"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="5%"
                          stopColor="#7C6CFF"
                          stopOpacity={0.35}
                        />
                        <stop
                          offset="95%"
                          stopColor="#7C6CFF"
                          stopOpacity={0}
                        />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="name"
                      stroke="#8491A6"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      stroke="#8491A6"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v) => `${(v / 1000000).toFixed(1)}M`}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--nexora-surface)",
                        borderColor: "var(--nexora-border)",
                        borderRadius: "12px",
                        fontSize: "12px",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="income"
                      stroke="#7C6CFF"
                      strokeWidth={2}
                      fill="url(#incomeGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t("dashboard.widgets.goalProgress")}</CardTitle>
                <Target className="h-4 w-4 text-accent" />
              </CardHeader>
              <div className="space-y-4">
                {[
                  { title: "NEXORA OS MVP yakunlash", progress: 82 },
                  { title: "10,000,000 UZS jamg‘arma", progress: 65 },
                  { title: "Ingliz tili C1 tayyorgarlik", progress: 48 },
                ].map((g) => (
                  <div key={g.title} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-text-primary">
                        {g.title}
                      </span>
                      <span className="font-mono text-text-secondary">
                        {g.progress}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-elevated">
                      <div
                        className="h-full rounded-full bg-accent transition-all"
                        style={{ width: `${g.progress}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>{t("dashboard.widgets.priorityTasks")}</CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate("/tasks")}
                >
                  Barchasi
                </Button>
              </CardHeader>
              <div className="space-y-2.5">
                {[
                  {
                    title: "Backend API integratsiyasini tekshirish",
                    priority: "high",
                    time: "16:00",
                  },
                  {
                    title: "Oylik moliyaviy hisobotni ko‘rib chiqish",
                    priority: "medium",
                    time: "18:30",
                  },
                  {
                    title: "Startap pitch deck yangilash",
                    priority: "high",
                    time: "Ertaga",
                  },
                ].map((task) => (
                  <div
                    key={task.title}
                    className="flex items-center justify-between rounded-xl border border-border bg-bg/60 px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-4 w-4 rounded-md border border-border" />
                      <span className="text-sm text-text-primary">
                        {task.title}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          task.priority === "high" ? "danger" : "warning"
                        }
                      >
                        {task.priority}
                      </Badge>
                      <span className="flex items-center gap-1 text-xs text-text-muted">
                        <Clock className="h-3 w-3" />
                        {task.time}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t("dashboard.widgets.aiBriefing")}</CardTitle>
                <Sparkles className="h-4 w-4 text-accent-secondary" />
              </CardHeader>
              <p className="text-xs leading-relaxed text-text-secondary">
                Bugun 3 ta muhim vazifa va 1 ta uchrashuv rejalashtirilgan.
                Moliyaviy xarajatlar oylik me’yor doirasida. Kechki soat 18:00
                dan keyin 2 soatlik bo‘sh vaqt mavjud.
              </p>
            </Card>
          </div>
        </>
      ) : (
        <LiveOverview />
      )}
    </div>
  );
}
function LiveOverview() {
  const { hideBalances } = useUIStore();
  const navigate = useNavigate();
  const report = useLive("monthly", () => reportsApi.get({ period: "month" }));
  const tasks = useCollection("tasks");
  const accounts = useCollection("accounts");
  const today = useLive("report", () => reportsApi.get({ period: "day" }));
  const queries = [report, tasks, accounts, today];
  if (queries.some((q) => q.isError))
    return (
      <Button onClick={() => queries.forEach((q) => q.refetch())}>
        Qayta yuklash
      </Button>
    );
  if (!report.data || !tasks.data || !accounts.data || !today.data)
    return <p>Yuklanmoqda…</p>;
  const open = tasks.data.filter((row) => !row.data.done);
  const priority = { high: 0, normal: 1, low: 2 };
  open.sort((a, b) => priority[a.data.priority] - priority[b.data.priority]);
  return (
    <>
      <div className="grid gap-4 md:grid-cols-3">
        {report.data.totals.map((total) => (
          <Card key={total.currency}>
            <CardHeader>
              <CardTitle>Joriy oy</CardTitle>
              <Badge>{total.currency}</Badge>
            </CardHeader>
            <p className="my-3 text-xl font-semibold">
              {formatMoney(total.net, total.currency, hideBalances)}
            </p>
            <p className="text-sm text-success">
              Kirim · {formatMoney(total.income, total.currency, hideBalances)}
            </p>
            <p className="text-sm text-danger">
              Xarajat ·{" "}
              {formatMoney(total.expense, total.currency, hideBalances)}
            </p>
          </Card>
        ))}
        <Card>
          <CardTitle>Vazifalar</CardTitle>
          <p className="mt-4 text-2xl font-bold">{open.length} ta ochiq</p>
          <p className="text-text-secondary">
            {tasks.data.length - open.length} ta bajarildi
          </p>
        </Card>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Hisoblar</CardTitle>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => navigate("/finance")}
            >
              Moliya
            </Button>
          </CardHeader>
          {!accounts.data.length && (
            <p>Hisob ochish uchun Moliya bo‘limiga o‘ting.</p>
          )}
          {accounts.data.map((a) => (
            <div
              key={a.id}
              className="flex flex-wrap justify-between border-b border-border py-3"
            >
              <span>{a.data.title}</span>
              <strong>
                {formatMoney(
                  today.data!.balances.find((b) => b.accountId === a.id)
                    ?.balance ?? "0",
                  a.data.currency,
                  hideBalances,
                )}
              </strong>
            </div>
          ))}
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Ochiq vazifalar</CardTitle>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => navigate("/tasks")}
            >
              Barchasi
            </Button>
          </CardHeader>
          {!open.length && <p>Ochiq vazifalar yo‘q.</p>}
          {open.slice(0, 6).map((row) => (
            <div
              className="flex justify-between gap-3 border-b border-border py-3"
              key={row.id}
            >
              <span className="truncate">{row.data.title}</span>
              <Badge>{row.data.priority}</Badge>
            </div>
          ))}
        </Card>
      </div>
    </>
  );
}
