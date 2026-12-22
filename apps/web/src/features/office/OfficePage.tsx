import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Send, X } from "lucide-react";
import { agents } from "@shared/agents";
import type { Office, OfficeTask } from "@shared/index";
import { Button } from "@/components/ui/Button";
import { useWrite } from "@/hooks/useLive";
import { cn } from "@/lib/utils";
import { apiRequest } from "@/services/api";
import { useAuthStore } from "@/stores/authStore";
import { useUIStore } from "@/stores/uiStore";
import { Microphone } from "../assistant/Voice";
import { OfficeScene } from "./scene";
import {
  agentById,
  agentMoods,
  deliveries,
  demoOffice,
  isOpen,
  moods,
  statuses,
  threads,
} from "./state";

const post = (path: string, body: object = {}) =>
  apiRequest("/office" + path, { method: "POST", body: JSON.stringify(body) });
const empty: Office = { runner: false, agents: [], tasks: [] };

function Room({
  office,
  selected,
  select,
}: {
  office: Office;
  selected: string;
  select: (id: string) => void;
}) {
  const dark = useUIStore((s) => s.theme === "dark");
  const canvas = useRef<HTMLCanvasElement>(null);
  const labels = useRef(new Map<string, HTMLElement>());
  const scene = useRef<OfficeScene | null>(null);
  const before = useRef<OfficeTask[] | null>(null);
  const [flat, setFlat] = useState(false);
  const state = useMemo(() => agentMoods(office), [office]);
  useEffect(() => {
    try {
      scene.current = new OfficeScene(
        canvas.current!,
        labels.current,
        agents,
        select,
      );
    } catch {
      // No WebGL. The buttons below still show every agent.
      setFlat(true);
    }
    return () => {
      scene.current?.dispose();
      scene.current = null;
    };
  }, [select]);
  useEffect(() => {
    scene.current?.update(
      state,
      before.current ? deliveries(before.current, office.tasks) : [],
      dark,
    );
    before.current = office.tasks;
  }, [office, state, dark]);
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl",
        flat
          ? "flex flex-wrap content-start gap-2"
          : "h-[36dvh] min-h-[270px] lg:h-full",
      )}
    >
      {!flat && (
        <canvas
          ref={canvas}
          aria-hidden="true"
          className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing"
        />
      )}
      {agents.map(({ id, name, short, color }) => (
        <button
          key={id}
          type="button"
          aria-pressed={selected === id}
          aria-label={`${name}: ${moods[state[id]]}`}
          onClick={() => select(id)}
          ref={(node) => {
            if (node) labels.current.set(id, node);
            else labels.current.delete(id);
          }}
          className={cn(
            "!min-h-0 rounded-lg bg-surface/90 px-2 py-1 text-left text-[11px] leading-tight shadow-sm lg:text-xs",
            !flat && "absolute left-0 top-0 whitespace-nowrap",
            selected === id && "ring-2 ring-accent",
          )}
        >
          <span className="flex items-center gap-1.5 font-semibold">
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                state[id] === "running" && "animate-pulse",
              )}
              style={{
                background: state[id] === "offline" ? "#7b7f88" : color,
              }}
            />
            {short ?? name}
          </span>
          <span
            className={cn(
              "text-text-secondary",
              state[id] === "waiting"
                ? "text-warning"
                : !flat && "hidden sm:block",
            )}
          >
            {moods[state[id]]}
          </span>
        </button>
      ))}
    </div>
  );
}

function Result({ task }: { task: OfficeTask }) {
  const [full, setFull] = useState<string>();
  const load = useWrite();
  if (!task.result) return null;
  return (
    <div className="space-y-2 break-words text-sm leading-6 [&_a]:underline [&_code]:font-mono [&_code]:text-xs [&_h1]:font-semibold [&_h2]:font-semibold [&_h3]:font-semibold [&_ol]:list-decimal [&_ol]:pl-5 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-elevated [&_pre]:p-3 [&_table]:block [&_table]:overflow-x-auto [&_td]:pr-3 [&_ul]:list-disc [&_ul]:pl-5">
      {/* Agent text can carry remote images that would report when it is read. */}
      <Markdown remarkPlugins={[remarkGfm]} disallowedElements={["img"]}>
        {full ?? task.result}
      </Markdown>
      {task.cut && !full && (
        <Button
          size="sm"
          variant="outline"
          disabled={load.isPending}
          onClick={() =>
            load.mutate(async () => {
              const row = await apiRequest<{ data: OfficeTask }>(
                "/records/office/" + task.id,
              );
              setFull(row.data.result);
            })
          }
        >
          To‘liq ko‘rish
        </Button>
      )}
    </div>
  );
}

function Status({ task }: { task: OfficeTask }) {
  return (
    <span
      className={cn(
        "shrink-0 text-xs text-text-secondary",
        task.status === "waiting" && "text-warning",
        task.status === "failed" && "text-danger",
      )}
    >
      {statuses[task.status]}
    </span>
  );
}

export default function OfficePage() {
  const { user, isDemoMode: demo } = useAuthStore();
  const [selected, setSelected] = useState("director");
  const [input, setInput] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const write = useWrite();
  const query = useQuery({
    queryKey: ["live", user?.id, "office"],
    queryFn: () => apiRequest<Office>("/office"),
    enabled: !!user && !demo,
    refetchInterval: ({ state }) =>
      state.data?.tasks.some(isOpen) ? 3000 : 8000,
  });
  const office = demo ? demoOffice : (query.data ?? empty);
  const talks = useMemo(() => threads(office.tasks), [office.tasks]);
  const newest = office.tasks[0]?.id;
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [newest]);
  const target = agentById.get(selected)!;
  const act = (task: OfficeTask, action: "approve" | "cancel") =>
    write.mutate(() => post(`/${task.id}/${action}`));
  function send() {
    const text = input.trim();
    if (!text || write.isPending || demo) return;
    write.mutate(() => post("", { text, agent: selected }), {
      onSuccess: () => setInput(""),
    });
  }
  const stop = (task: OfficeTask) =>
    isOpen(task) && !demo ? (
      <Button
        size="sm"
        variant="ghost"
        disabled={write.isPending}
        onClick={() => act(task, "cancel")}
      >
        <X size={14} />
        {task.status === "waiting" ? "Rad etish" : "To‘xtatish"}
      </Button>
    ) : null;

  return (
    <section className="flex flex-col gap-4 lg:h-[calc(100dvh-8rem)] lg:flex-row">
      <div className="min-w-0 lg:flex-1">
        <h2 className="sr-only">Agentlar ofisi</h2>
        <Room office={office} selected={selected} select={setSelected} />
      </div>
      <div className="flex min-w-0 flex-col gap-3 lg:w-[380px] lg:shrink-0">
        {query.isError ? (
          <div className="flex items-center justify-between gap-3 text-sm text-danger">
            Ofis holatini yuklab bo‘lmadi.
            <Button
              size="sm"
              variant="secondary"
              onClick={() => query.refetch()}
            >
              Qayta yuklash
            </Button>
          </div>
        ) : (
          query.data &&
          !office.runner && (
            <div className="space-y-2 rounded-xl bg-warning/10 p-3 text-sm">
              <p className="font-semibold">Agentlar hali ishga kelmagan</p>
              <p className="text-text-secondary">
                Kompyuteringizda loyiha papkasini oching va shu buyruqni bering.
                Yozgan topshiriqlaringiz navbatda kutadi.
              </p>
              <code className="block select-all rounded-lg bg-bg px-3 py-2 font-mono text-xs">
                npm run office
              </code>
            </div>
          )
        )}
        <div
          ref={list}
          className="min-h-0 flex-1 space-y-6 overflow-y-auto lg:pr-1"
        >
          {!talks.length && !query.isLoading && (
            <p className="py-6 text-sm text-text-secondary">
              Direktorga nima qilish kerakligini yozing. U ishni agentlarga
              bo‘lib beradi va natijani shu yerda aytadi.
            </p>
          )}
          {talks.map(({ root, steps }) => {
            const early = steps.length > 0 && isOpen(root);
            return (
              <article key={root.id} className="space-y-3">
                <p className="ml-auto w-fit max-w-[90%] whitespace-pre-wrap break-words rounded-2xl bg-accent px-4 py-2.5 text-sm text-white">
                  {root.text}
                </p>
                {early && <Result task={root} />}
                {steps.length > 0 && (
                  <ul className="space-y-2">
                    {steps.map((step) => (
                      <li
                        key={step.id}
                        className="rounded-xl bg-surface p-3 text-sm"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{
                              background: agentById.get(step.agent)?.color,
                            }}
                          />
                          <span className="min-w-0 flex-1 truncate font-semibold">
                            {agentById.get(step.agent)?.name}
                          </span>
                          <Status task={step} />
                        </div>
                        <p className="mt-1 whitespace-pre-wrap break-words text-text-secondary">
                          {step.text}
                        </p>
                        {step.result && (
                          <details className="mt-2">
                            <summary className="text-xs font-medium">
                              Javobi
                            </summary>
                            <div className="pt-2">
                              <Result task={step} />
                            </div>
                          </details>
                        )}
                        {step.status === "waiting" && (
                          <div className="mt-2 flex gap-2">
                            <Button
                              size="sm"
                              disabled={write.isPending || demo}
                              onClick={() => act(step, "approve")}
                            >
                              <Check size={14} />
                              Ruxsat berish
                            </Button>
                            {stop(step)}
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
                {!early && <Result task={root} />}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-text-secondary">
                    {agentById.get(root.agent)?.name}
                  </span>
                  <span className="flex items-center gap-2">
                    {root.agent !== "director" && root.status === "done" && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={write.isPending || demo}
                        onClick={() =>
                          write.mutate(() =>
                            post("", {
                              agent: "director",
                              aboutId: root.id,
                              text: `${agentById.get(root.agent)?.name} natijasini ko‘rib chiq va kerakli ishlarni tashkil qil.`,
                            }),
                          )
                        }
                      >
                        <Send size={14} />
                        Direktorga yuborish
                      </Button>
                    )}
                    <Status task={root} />
                    {stop(root)}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
        <form
          className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] space-y-2 rounded-2xl border border-border bg-surface p-3 lg:static"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <label className="flex items-center gap-2 text-xs text-text-secondary">
            Kimga
            <select
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
              className="min-w-0 flex-1 rounded-lg bg-elevated px-2 py-1.5 text-text-primary"
            >
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} · {a.role}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end gap-2">
            <textarea
              rows={2}
              maxLength={4000}
              aria-label={"Topshiriq: " + target.name}
              className="min-w-0 flex-1 resize-none bg-transparent text-sm outline-none"
              placeholder={
                selected === "director"
                  ? "Masalan: narxlar sahifasini yangilab ber"
                  : target.name + "ga topshiriq"
              }
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  send();
                }
              }}
            />
            <Microphone
              append={(text) => setInput((s) => (s + " " + text).trim())}
              disabled={write.isPending}
            />
            <Button
              type="submit"
              size="icon"
              aria-label="Yuborish"
              disabled={write.isPending || demo || !input.trim()}
            >
              <Send size={16} />
            </Button>
          </div>
        </form>
      </div>
    </section>
  );
}
