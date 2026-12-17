import { foodPhotoRequest } from "../health/photo";
import type { HealthKey } from "@shared/health";
import { Camera } from "./Camera";
import { Camera as Photo, Undo2 } from "lucide-react";
import { Microphone, Speak } from "./Voice";
import { useCollection } from "@/hooks/useLive";
import { useState, useRef, useEffect, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { isHealthMessage } from "../health/analyze";
import { HealthEditor } from "../health/HealthEditor";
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
    confirmedAt?: string;
    undone?: boolean;
    action: {
      kind?: string;
      help?: string;
      reply?: string;
      memoryId?: string;
      briefing?: { items: string[]; count: number };
      conflict?: boolean;
      report?: Report;
      input?: Record<string, unknown>;
      id?: string;
      progress?: number;
    };
  };
}
function ApprovedMemory({ id }: { id: string }) {
  const preferences = useCollection("preferences");
  const entry = preferences.data?.find((r) => r.id === id && r.data.approved);
  return (
    <p>
      {preferences.isLoading
        ? "Yuklanmoqda…"
        : (entry?.data.value ?? "Qaydga ruxsat berilmagan yoki u o‘chirilgan.")}
    </p>
  );
}
export function AssistantPage() {
  const [food, setFood] = useState(false);
  const [photoFood, setPhotoFood] = useState<HealthKey>();
  const [health, setHealth] = useState("");
  const navigate = useNavigate();
  const [camera, showCamera] = useState(false);
  const closeCamera = useCallback(() => showCamera(false), []);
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
    if (foodPhotoRequest(text)) {
      setFood(true);
      showCamera(true);
      setInput("");
      return;
    }
    if (/^kamerani och[.!?]?$/i.test(text)) {
      setFood(false);
      showCamera(true);
      setInput("");
      return;
    }
    // Health drafts are private. Keep the transcript out of chat history.
    if (
      /^(?:(?:hey )?(?:polvonovvs|polvonos|nexora)(?: (?:agent|eyjent))?[,! ]+)?(?:health|salomatlik|bugungi (?:health|salomatlik) tahlili|bugun nimalar yedim|bugun qancha kaloriya (?:oldim|yedim))[.!?]*$/i.test(
        text,
      )
    ) {
      navigate("/health");
      return;
    }
    if (isHealthMessage(text)) {
      setHealth(text);
      return;
    }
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
    <section className="flex h-[calc(100dvh-12rem)] min-h-[330px] flex-col gap-3 lg:h-[calc(100dvh-8rem)]">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex gap-2 text-lg font-bold">
          <Bot className="text-accent" /> {t("nav.assistant")}
        </h2>
        <a className="text-sm text-accent underline" href="/ovoz/?voice=1">Ovoz</a>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setFood(false);
            showCamera(true);
          }}
        >
          <Photo size={16} />
          Kamera
        </Button>
      </div>
      {camera && (
        <Camera
          food={food}
          close={closeCamera}
          choose={(id) => {
            closeCamera();
            setPhotoFood(id);
          }}
        />
      )}
      {(health || photoFood) && (
        <HealthEditor
          draft={photoFood ? { start: photoFood } : { text: health }}
          close={() => {
            setPhotoFood(undefined);
            setHealth("");
          }}
          saved={() => {
            setInput("");
            setPhotoFood(undefined);
            setHealth("");
            navigate("/health");
          }}
        />
      )}
      <Card className="min-h-0 flex-1 overflow-y-auto space-y-5 p-3">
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
                  {a.memoryId && <ApprovedMemory id={a.memoryId} />}
                  {a.briefing && a.briefing.count > 5 && (
                    <details>
                      <summary>Kun tartibi</summary>
                      {a.briefing.items.map((v, i) => (
                        <p key={i}>{v}</p>
                      ))}
                    </details>
                  )}
                  <Speak
                    text={a.briefing?.items.join(". ") || (
                      a.help ??
                      a.reply ??
                      (a.kind
                        ? "Tasdiqlashdan oldin ma’lumotlarni tekshiring."
                        : "Hisobot"))
                    }
                  />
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
                        <div className="flex flex-wrap gap-2 items-center">
                          <span role="status">Tasdiqlandi</span>
                          {!a.id &&
                            data.confirmedAt &&
                            Date.now() - Date.parse(data.confirmedAt) <
                              600000 && (
                              <Button
                                size="sm"
                                variant="secondary"
                                disabled={write.isPending}
                                onClick={() => {
                                  if (
                                    confirm("Yaratilgan yozuv qaytarilsinmi?")
                                  )
                                    write.mutate(() =>
                                      apiRequest("/agent/" + id + "/undo", {
                                        method: "POST",
                                        body: JSON.stringify({
                                          recordId: data.confirmed,
                                        }),
                                      }),
                                    );
                                }}
                              >
                                <Undo2 size={14} />
                                Qaytarish
                              </Button>
                            )}
                        </div>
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
      <div className="flex shrink-0 gap-2 overflow-x-auto [&>button]:shrink-0">
        {["Bugungi rejam", "Health", "Haftalik hisobot", "Startaplarim"].map(
          (text) => (
            <Button
              key={text}
              size="sm"
              variant="secondary"
              disabled={write.isPending}
              onClick={() => send(text)}
            >
              {text}
            </Button>
          ),
        )}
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
          aria-label="Buyruq"
          disabled={write.isPending}
          value={input}
          maxLength={4000}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t("dashboard.commandPlaceholder")}
        />
        <Microphone
          append={(text) => setInput((s) => (s + " " + text).trim())}
          disabled={write.isPending || camera}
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
