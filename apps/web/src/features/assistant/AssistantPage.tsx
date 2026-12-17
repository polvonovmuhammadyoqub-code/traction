import { useState, useRef, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Send, Bot } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { agentApi, apiRequest } from "@/services/api";
import { useLive, useWrite } from "@/hooks/useLive";
import { useAuthStore } from "@/stores/authStore";
import type { Report } from "@shared/index";
import { formatMoney } from "@/lib/utils";

interface Chat {
  id: string;
  data: {
    text: string;
    confirmed?: string;
    undone?: boolean;
    action: {
      kind?: string;
      help?: string;
      reply?: string;
      conflict?: boolean;
      report?: Report;
      input?: Record<string, unknown>;
      id?: string;
      progress?: number;
    };
  };
}
export function AssistantPage() {
  const { t } = useTranslation();
  const { state } = useLocation();
  const [input, setInput] = useState<string>(state?.command ?? "");
  const retry = useRef<{ text: string; key: string } | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const demo = useAuthStore((s) => s.isDemoMode);
  const history = useLive("chat", () =>
    apiRequest<Chat[]>("/records/chat?limit=100"),
  );
  const write = useWrite();
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "nearest" });
  }, [history.data?.[0]?.id]);
  if (demo) return <p>Agentdan foydalanish uchun hisobingizga kiring.</p>;
  function send(text: string) {
    text = text.trim();
    if (!text || write.isPending) return;
    const key =
      retry.current?.text === text ? retry.current.key : crypto.randomUUID();
    retry.current = { text, key };
    write.mutate(() => agentApi.propose(text, key), {
      onSuccess: () => {
        retry.current = null;
        setInput("");
      },
    });
  }
  return (
    <section className="flex h-[calc(100dvh-11rem)] flex-col gap-4">
      <h2 className="flex gap-2 text-xl font-bold">
        <Bot className="text-accent" /> {t("nav.assistant")}
      </h2>
      <Card className="flex-1 overflow-y-auto space-y-5 p-4">
        {history.isError ? (
          <Button onClick={() => history.refetch()}>Qayta yuklash</Button>
        ) : history.isLoading ? (
          "Yuklanmoqda…"
        ) : !history.data?.length ? (
          "Bugungi rejangizni so‘rang yoki yangi vazifa yozing."
        ) : null}
        {history.data
          ?.slice()
          .reverse()
          .map(({ id, data }) => {
            const a = data.action;
            return (
              <article key={id} className="space-y-2 break-words text-sm">
                <p className="ml-auto w-fit max-w-[90%] rounded-2xl bg-accent px-4 py-3 text-white">
                  {data.text}
                </p>
                <div className="max-w-xl rounded-2xl border border-border bg-bg p-4 space-y-3">
                  <p>
                    {a.help ??
                      a.reply ??
                      (a.kind ? "Amalni tekshiring" : "Hisobot")}
                  </p>
                  {a.report?.totals.map((row) => (
                    <p key={row.currency}>
                      Kirim {formatMoney(row.income, row.currency)} · Xarajat{" "}
                      {formatMoney(row.expense, row.currency)}
                    </p>
                  ))}
                  {a.kind && (
                    <>
                      <strong>{a.kind}</strong>
                      <dl className="space-y-1 text-xs">
                        {Object.entries(
                          a.input ?? { id: a.id, progress: a.progress },
                        ).map(([key, value]) => (
                          <div className="flex justify-between gap-3" key={key}>
                            <dt className="text-text-muted">{key}</dt>
                            <dd className="break-all">{String(value)}</dd>
                          </div>
                        ))}
                      </dl>
                      {data.undone ? (
                        "Qaytarildi"
                      ) : data.confirmed ? (
                        <span role="status">Tasdiqlandi</span>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            disabled={write.isPending}
                            onClick={() =>
                              write.mutate(() => agentApi.confirm(id))
                            }
                          >
                            {t("common.confirm")}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={write.isPending}
                            onClick={() =>
                              write.mutate(() =>
                                apiRequest("/records/chat/" + id, {
                                  method: "DELETE",
                                }),
                              )
                            }
                          >
                            {t("common.cancel")}
                          </Button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </article>
            );
          })}
        <div ref={bottom} />
      </Card>
      <div className="flex flex-wrap gap-2">
        {["Bugungi rejam", "Haftalik hisobot", "Startaplarim"].map((text) => (
          <Button
            key={text}
            size="sm"
            variant="secondary"
            disabled={write.isPending}
            onClick={() => send(text)}
          >
            {text}
          </Button>
        ))}
      </div>
      <form
        className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-2 pl-4"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <input
          className="min-w-0 flex-1 text-sm outline-none"
          disabled={write.isPending}
          value={input}
          maxLength={4000}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t("dashboard.commandPlaceholder")}
        />
        <Button
          aria-label="Yuborish"
          disabled={write.isPending || !input.trim()}
          type="submit"
        >
          <Send size={16} />
        </Button>
      </form>
    </section>
  );
}
