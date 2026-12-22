import type { RecordItem } from "@prisma/client";
import { DateTime } from "luxon";
import { data, report } from "./domain";

/** Summarises each project for the Traction agent and the daily report. */
export function startups(all: RecordItem[], now: DateTime) {
  return all
    .filter((r) => r.kind === "projects")
    .slice(0, 20)
    .map((project) => {
      const linked = all.filter((r) => data(r).projectId === project.id);
      const open = linked.filter((r) => r.kind === "tasks" && !data(r).done);
      const { stage, progress, stack } = project.data as Record<
        string,
        unknown
      >;
      const customers: Record<string, number> = {};
      for (const row of linked.filter((r) => r.kind === "customers")) {
        const key = String((row.data as Record<string, unknown>).stage);
        customers[key] = (customers[key] ?? 0) + 1;
      }
      return {
        title: data(project).title,
        stage,
        progress,
        stack,
        openTasks: open.length,
        nextTasks: open.slice(0, 8).map((r) => data(r).title),
        overdueTasks: open
          .filter((r) => {
            const { deadline } = data(r);
            return deadline && Date.parse(deadline) < +now;
          })
          .slice(0, 8)
          .map((r) => data(r).title),
        customers,
        goals: linked
          .filter((r) => ["goals", "milestones", "roadmaps"].includes(r.kind))
          .slice(0, 8)
          .map((r) => ({ title: data(r).title, progress: data(r).progress })),
        monthTotals: report(all, now, "month", project.id).totals.filter(
          (t) => t.income !== "0.00" || t.expense !== "0.00",
        ),
      };
    });
}
