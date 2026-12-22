import { agents } from "@shared/agents";
import type { Office, OfficeTask } from "@shared/index";

export type Mood =
  "offline" | "idle" | "queued" | "running" | "waiting" | "watching";
export const moods: Record<Mood, string> = {
  offline: "Ulanmagan",
  idle: "Bo‘sh",
  queued: "Navbatda",
  running: "Ishlayapti",
  waiting: "Ruxsat kutmoqda",
  watching: "Kuzatmoqda",
};
export const statuses: Record<OfficeTask["status"], string> = {
  waiting: "Ruxsatingiz kerak",
  queued: "Navbatda",
  running: "Ishlayapti",
  delegated: "Agentlar ishlayapti",
  done: "Tayyor",
  failed: "Bajarilmadi",
  cancelled: "Bekor qilindi",
};
export const agentById = new Map(agents.map((a) => [a.id, a]));
export const isOpen = (task: OfficeTask) =>
  ["waiting", "queued", "running", "delegated"].includes(task.status);

export function agentMoods(office: Office): Record<string, Mood> {
  return Object.fromEntries(
    agents.map(({ id }) => {
      const own = new Set(
        office.tasks.filter((t) => t.agent === id).map((t) => t.status),
      );
      const mood: Mood = !office.agents.includes(id)
        ? "offline"
        : own.has("running")
          ? "running"
          : own.has("waiting")
            ? "waiting"
            : own.has("delegated")
              ? "watching"
              : own.has("queued")
                ? "queued"
                : "idle";
      return [id, mood];
    }),
  );
}

/** Groups tasks into conversations, oldest first. */
export function threads(tasks: OfficeTask[]) {
  const ordered = [...tasks].reverse();
  return ordered
    .filter((t) => !t.rootId)
    .map((root) => ({
      root,
      steps: ordered.filter((t) => t.rootId === root.id),
    }));
}

export type Delivery = { agent: string; back: boolean };
/** Finds work handed out or returned between two polls, for the flying papers. */
export function deliveries(
  before: OfficeTask[],
  after: OfficeTask[],
): Delivery[] {
  const old = new Map(before.map((t) => [t.id, t]));
  return after.flatMap((t): Delivery[] => {
    if (!t.rootId) return [];
    const last = old.get(t.id);
    if (!last) return isOpen(t) ? [{ agent: t.agent, back: false }] : [];
    return isOpen(last) && !isOpen(t) ? [{ agent: t.agent, back: true }] : [];
  });
}

const at = "2026-01-01T00:00:00.000Z";
const sample = (
  id: string,
  agent: string,
  status: OfficeTask["status"],
  text: string,
  more: Partial<OfficeTask> = {},
): OfficeTask => ({
  id,
  agent,
  status,
  text,
  round: 1,
  createdAt: at,
  updatedAt: at,
  ...more,
});
/** Made-up data for demo mode only. */
export const demoOffice: Office = {
  runner: true,
  agents: agents.map((a) => a.id),
  tasks: [
    sample("s4", "traction", "done", "Bugungi rejam", {
      rootId: "r",
      result: "15:00 mijoz bilan uchrashuv. Vazifa: narxlar sahifasi.",
    }),
    sample("s3", "antigravity", "waiting", "Narxlar sahifasini yangila.", {
      rootId: "r",
    }),
    sample("s2", "nemotron", "running", "Uchta tarif rejasini solishtir.", {
      rootId: "r",
    }),
    sample("s1", "gemini", "running", "Narxlar sahifasi uchun matn yoz.", {
      rootId: "r",
    }),
    sample(
      "r",
      "director",
      "delegated",
      "Narxlar sahifasini bugungi uchrashuvga tayyorla.",
      {
        result:
          "Gemini matn yozadi, Nemotron tariflarni solishtiradi. Antigravity sahifani o‘zgartirishi uchun ruxsatingiz kerak.",
      },
    ),
  ],
};
