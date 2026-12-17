import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  Pencil,
  Plus,
  Search,
  Trash2,
  ArrowUpRight,
  Inbox,
} from "lucide-react";
import { type Item } from "@shared/index";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { useAuthStore } from "@/stores/authStore";
import { useUIStore } from "@/stores/uiStore";
import { useCollection, useWrite } from "@/hooks/useLive";
import { recordsApi } from "@/services/api";
import { timeLabel } from "@/lib/time";
import { formatMoney } from "@/lib/utils";
import { definitions, type Collection } from "./definitions";
import { Editor } from "./Editor";

type Row = Item<Collection>;
type Edit = { kind: Collection; row?: Row; preset?: Record<string, string> };
export function Tabs({
  kinds,
  active,
  select,
}: {
  kinds: Collection[];
  active: Collection;
  select: (key: Collection) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {kinds.map((k) => (
        <Button
          key={k}
          aria-pressed={k === active}
          size="sm"
          variant={k === active ? "primary" : "secondary"}
          onClick={() => select(k)}
        >
          {definitions[k].plural}
        </Button>
      ))}
    </div>
  );
}
export function Section({
  page,
  kinds,
  children,
  hint,
}: {
  page: string;
  kinds: Collection[];
  children?: ReactNode;
  hint?: string;
}) {
  const { t } = useTranslation();
  const [kind, select] = useState<Collection>(kinds[0]);
  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-xl font-bold">{t("nav." + page)}</h2>
        {hint && <p className="mt-1 text-sm text-text-secondary">{hint}</p>}
      </div>
      {kinds.length > 1 && <Tabs {...{ kinds, active: kind, select }} />}
      <Records kind={kind} key={kind} />
      {children}
    </section>
  );
}

export function Records({ kind }: { kind: Collection }) {
  const { t } = useTranslation();
  const { user, isDemoMode } = useAuthStore();
  const hidden = useUIStore((s) => s.hideBalances);
  const query = useCollection(kind);
  const write = useWrite();
  const [search, setSearch] = useState("");
  const [editing, edit] = useState<Edit>();
  const def = definitions[kind];
  const zone = user?.timezone ?? "Asia/Tashkent";
  if (isDemoMode)
    return <p>Shaxsiy ma’lumotlar bilan ishlash uchun hisobingizga kiring.</p>;
  if (query.isError)
    return <Button onClick={() => query.refetch()}>{t("common.retry")}</Button>;
  if (!query.data) return <p role="status">{t("common.loading")}</p>;
  const rows = query.data.filter((row) =>
    Object.values(row.data)
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  function remove(row: Row) {
    if (
      !write.isPending &&
      window.confirm("«" + row.data.title + "» o‘chirilsinmi?")
    )
      write.mutate(() => recordsApi.remove(kind, row.id));
  }
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex min-w-0 flex-auto items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-sm sm:max-w-xs">
          <Search size={16} className="text-text-muted" />
          <input
            className="min-w-0 flex-1"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("common.search")}
          />
          <span className="text-text-muted">{rows.length}</span>
        </label>
        <Button onClick={() => edit({ kind })}>
          <Plus size={16} />
          {def.name}
        </Button>
      </div>
      {!rows.length && (
        <Card className="grid place-items-center gap-3 border-dashed py-10 text-text-secondary">
          <Inbox className="text-accent" />
          <p className="text-sm">{t("common.empty")}</p>
        </Card>
      )}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {rows.map((row) => {
          const d = row.data;
          const values: Record<string, unknown> = { ...d };
          const isNote = kind === "notes" || kind === "ideas";
          const extra: Collection | undefined =
            kind === "projects"
              ? "roadmaps"
              : kind === "goals"
                ? "milestones"
                : kind === "subjects"
                  ? "homework"
                  : kind === "customers"
                    ? "meetings"
                    : undefined;
          return (
            <Card key={row.id} className="flex min-w-0 flex-col gap-3">
              <header className="flex items-start justify-between gap-2">
                <h3 className="min-w-0 pt-1.5 font-semibold [overflow-wrap:anywhere]">
                  {d.title}
                </h3>
                <div className="flex shrink-0">
                  <Button
                    size="icon"
                    aria-label={t("common.edit")}
                    variant="ghost"
                    onClick={() => edit({ kind, row })}
                  >
                    <Pencil size={15} />
                  </Button>
                  <Button
                    size="icon"
                    aria-label={t("common.delete")}
                    disabled={write.isPending}
                    variant="ghost"
                    onClick={() => remove(row)}
                  >
                    <Trash2 size={15} />
                  </Button>
                </div>
              </header>
              <div className="flex flex-wrap gap-2">
                {def.fields.map((f) =>
                  f.choices && values[f.key] ? (
                    <Badge variant="accent" key={f.key}>
                      {f.choices[String(values[f.key])]}
                    </Badge>
                  ) : null,
                )}
                {["category", "stage", "folder", "company"].map((k) =>
                  values[k] ? <Badge key={k}>{String(values[k])}</Badge> : null,
                )}
                {"tags" in d &&
                  d.tags?.map((tag, i) => <Badge key={i}>#{tag}</Badge>)}
                {"approved" in d && (
                  <Badge variant={d.approved ? "success" : "default"}>
                    {d.approved ? "Tasdiqlangan" : "Faqat shaxsiy"}
                  </Badge>
                )}
              </div>
              {["body", "value", "email", "stack"].map((k) =>
                values[k] ? (
                  <p
                    key={k}
                    className="max-h-48 overflow-auto whitespace-pre-wrap text-sm text-text-secondary [overflow-wrap:anywhere]"
                  >
                    {String(values[k])}
                  </p>
                ) : null,
              )}
              {"amount" in d && (
                <p className="font-mono font-semibold">
                  {"saved" in d &&
                    formatMoney(d.saved, d.currency, hidden) + " / "}
                  {formatMoney(d.amount, d.currency, hidden)}
                </p>
              )}
              {"progress" in d && (
                <div className="space-y-1">
                  <p className="text-sm text-text-secondary">
                    {d.progress ?? 0}%
                  </p>
                  <progress
                    max="100"
                    className="h-2 w-full"
                    value={d.progress ?? 0}
                  />
                </div>
              )}
              <dl className="space-y-1 text-xs text-text-secondary">
                {def.fields
                  .filter((f) => f.ref && values[f.key])
                  .map((f) => (
                    <LinkName
                      key={f.key}
                      kind={f.ref!}
                      id={String(values[f.key])}
                      label={f.label}
                    />
                  ))}
                {def.fields.map((f) => {
                  const value = values[f.key];
                  if (
                    !value ||
                    !["date", "month", "datetime-local"].includes(f.type ?? "")
                  )
                    return null;
                  return (
                    <div
                      className="flex flex-wrap justify-between gap-2"
                      key={f.key}
                    >
                      <dt>{f.label}</dt>
                      <dd>
                        {f.type === "datetime-local"
                          ? timeLabel(String(value), zone)
                          : String(value)}
                      </dd>
                    </div>
                  );
                })}
              </dl>
              <footer className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-text-muted">
                <time dateTime={row.updatedAt}>
                  {timeLabel(row.updatedAt, zone)}
                </time>
                {isNote && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      edit({
                        kind: "tasks",
                        preset: {
                          title: d.title,
                          body: String(values.body ?? ""),
                        },
                      })
                    }
                  >
                    Vazifaga <ArrowUpRight size={14} />
                  </Button>
                )}
                {extra && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      edit({
                        kind: extra,
                        preset:
                          kind === "projects"
                            ? { projectId: row.id }
                            : kind === "goals"
                              ? { goalId: row.id }
                              : kind === "subjects"
                                ? { subjectId: row.id }
                                : {
                                    projectId: String(values.projectId),
                                    customerId: row.id,
                                  },
                      })
                    }
                  >
                    + {definitions[extra].name}
                  </Button>
                )}
                {"done" in d && (
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={write.isPending}
                    onClick={() =>
                      write.mutate(() =>
                        recordsApi.update(kind, row.id, {
                          ...d,
                          done: !d.done,
                        }),
                      )
                    }
                  >
                    {d.done ? "Qayta ochish" : "Bajarildi"}
                  </Button>
                )}
                {"enabled" in d && (
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={write.isPending}
                    onClick={() => {
                      if (!d.enabled && Date.parse(d.next) <= Date.now()) {
                        edit({ kind, row });
                        return;
                      }
                      write.mutate(() =>
                        recordsApi.update("jobs", row.id, {
                          ...d,
                          enabled: !d.enabled,
                        }),
                      );
                    }}
                  >
                    {d.enabled ? "To‘xtatish" : "Yoqish"}
                  </Button>
                )}
              </footer>
            </Card>
          );
        })}
      </div>
      {editing && <Editor {...editing} close={() => edit(undefined)} />}
    </div>
  );
}

function LinkName({
  kind,
  id,
  label,
}: {
  kind: import("@shared/index").Kind;
  id: string;
  label: string;
}) {
  const list = useCollection(kind);
  const record = list.data?.find((row) => row.id === id);
  return record && "title" in record.data ? (
    <div className="flex flex-wrap justify-between gap-2">
      <dt>{label}</dt>
      <dd className="truncate">{record.data.title}</dd>
    </div>
  ) : null;
}
