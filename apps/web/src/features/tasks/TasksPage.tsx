import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Editor } from "../records/Editor";
import { Plus, Pencil, Check, Trash2, List, Columns3 } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";

import { useCollection, useWrite } from "@/hooks/useLive";
import { recordsApi } from "@/services/api";
import { useAuthStore } from "@/stores/authStore";
export function TasksPage() {
  const { t } = useTranslation();
  const query = useCollection("tasks"),
    write = useWrite();
  const demo = useAuthStore((s) => s.isDemoMode);
  const tasks = (query.data ?? []).map(({ id, data }) => ({
    ...data,
    id,
    status: data.done ? "done" : "todo",
  }));
  const [view, setView] = useState<"list" | "kanban">("list");
  const [editing, edit] = useState<string>();
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");

  if (demo) return <p>Vazifalarni boshqarish uchun hisobingizga kiring.</p>;
  if (query.isError)
    return (
      <Button onClick={() => query.refetch()}>Yuklanmadi. Qayta urinish</Button>
    );
  if (!query.data) return <p>Yuklanmoqda…</p>;
  const selected = query.data.find((r) => r.id === editing);
  const addTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (write.isPending) return;
    if (!newTitle.trim()) {
      setNewTitle("");
      setCreating(true);
      return;
    }
    write.mutate(() => recordsApi.create("tasks", { title: newTitle.trim() }), {
      onSuccess: () => {
        setNewTitle("");
        toast.success("Vazifa qo‘shildi");
      },
    });
  };
  function toggleDone(id: string) {
    const task = query.data?.find((row) => row.id === id);
    if (task && !write.isPending)
      write.mutate(() =>
        recordsApi.update("tasks", id, { ...task.data, done: !task.data.done }),
      );
  }
  function removeTask(id: string) {
    if (!write.isPending && window.confirm("Vazifa o‘chirilsinmi?"))
      write.mutate(() => recordsApi.remove("tasks", id));
  }
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-text-primary">
            {t("nav.tasks")}
          </h2>
          <p className="text-xs text-text-secondary">
            Kunlik vazifalar, ustuvorlik va Kanban boshqaruvi
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-xl border border-border bg-surface p-1">
          <Button
            size="sm"
            variant={view === "list" ? "primary" : "ghost"}
            onClick={() => setView("list")}
          >
            <List className="h-3.5 w-3.5" />
            <span>Ro‘yxat</span>
          </Button>
          <Button
            size="sm"
            variant={view === "kanban" ? "primary" : "ghost"}
            onClick={() => setView("kanban")}
          >
            <Columns3 className="h-3.5 w-3.5" />
            <span>Kanban</span>
          </Button>
        </div>
      </div>

      {creating && <Editor kind="tasks" close={() => setCreating(false)} />}
      {selected && (
        <Editor kind="tasks" row={selected} close={() => edit(undefined)} />
      )}
      <form onSubmit={addTask} className="flex gap-2">
        <Input
          aria-label="Vazifa nomi"
          disabled={write.isPending}
          maxLength={160}
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Tezkor vazifa qo‘shish..."
        />
        <Button type="submit" disabled={write.isPending}>
          <Plus className="h-4 w-4" />
          <span>{t("common.create")}</span>
        </Button>
      </form>

      {!tasks.length ? (
        <p>Hozircha vazifalar yo‘q.</p>
      ) : view === "list" ? (
        <Card className="divide-y divide-border p-2">
          {tasks.map((task) => (
            <div
              key={task.id}
              className="flex flex-wrap items-center justify-between gap-3 px-3 py-3"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1 basis-36">
                <button
                  type="button"
                  onClick={() => toggleDone(task.id)}
                  aria-label="Toggle task"
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer ${
                    task.status === "done"
                      ? "border-success bg-success text-white"
                      : "border-border hover:border-accent"
                  }`}
                >
                  {task.status === "done" && <Check className="h-3.5 w-3.5" />}
                </button>
                <span
                  className={`truncate text-sm ${
                    task.status === "done"
                      ? "line-through text-text-muted"
                      : "text-text-primary"
                  }`}
                >
                  {task.title}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Badge
                  variant={
                    task.priority === "high"
                      ? "danger"
                      : task.priority === "normal"
                        ? "warning"
                        : "default"
                  }
                >
                  {task.priority}
                </Badge>
                <button
                  type="button"
                  aria-label={t("common.edit")}
                  className="p-1.5 text-text-secondary"
                  onClick={() => edit(task.id)}
                >
                  <Pencil size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => removeTask(task.id)}
                  aria-label={t("common.delete")}
                  className="rounded-lg p-1.5 text-text-muted hover:bg-danger/15 hover:text-danger transition-colors cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {(["todo", "done"] as const).map((col) => (
            <Card key={col} className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
                  {col === "todo" ? "Rejada" : "Bajarildi"}
                </span>
                <Badge>{tasks.filter((x) => x.status === col).length}</Badge>
              </div>
              <div className="space-y-2">
                {tasks
                  .filter((x) => x.status === col)
                  .map((task) => (
                    <div
                      key={task.id}
                      onClick={() => toggleDone(task.id)}
                      className="rounded-xl border border-border bg-bg p-3 text-sm text-text-primary hover:border-accent/50 transition-colors cursor-pointer"
                    >
                      {task.title}
                    </div>
                  ))}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
