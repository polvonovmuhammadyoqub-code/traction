import { DateTime } from "luxon";
import { Prisma } from "@prisma/client";
import {
  db,
  lock,
  data,
  due,
  rows,
  report,
  schedule,
  save,
  audit,
} from "./domain";
export async function tick(now = new Date()) {
  const users = await db.recordItem.findMany({
    where: { due: { lte: now } },
    select: { userId: true },
    distinct: ["userId"],
  });
  for (const { userId } of users)
    await db.$transaction(
      async (t) => {
        await lock(t, userId);
        const user = await t.user.findUnique({ where: { id: userId } });
        if (!user) return;
        const zone = user.timezone;
        const all = await rows(t, userId);
        for (const r of all
          .filter((r) => r.due && r.due <= now)
          .sort((a, b) => Number(a.kind === "jobs") - Number(b.kind === "jobs"))
          .slice(0, 50)) {
          const d = data(r),
            day = DateTime.fromJSDate(r.due!, { zone });
          const advance = (value: string) =>
            DateTime.fromISO(value, { zone })
              .plus({ [d.repeat!]: 1 })
              .toUTC()
              .toISO()!;
          let result: unknown;
          if (r.kind === "jobs") {
            result =
              d.type === "monthly"
                ? report(all, day, "month")
                : d.type === "weekly"
                  ? report(all, day, "week")
                  : d.type === "deadline"
                    ? all
                        .filter(
                          (i) =>
                            (data(i).deadline?.length === 10
                              ? data(i).deadline
                              : DateTime.fromISO(data(i).deadline ?? "", {
                                  zone,
                                }).toISODate()) === day.toISODate() &&
                            !data(i).done,
                        )
                        .map((i) => i.id)
                    : { ...schedule(all, day), ...report(all, day, "day") };
            d.next = advance(d.next!);
          } else if (d.next) {
            const tx = await save(t, userId, all, "transactions", {
              title: d.title,
              amount: d.amount,
              currency: d.currency,
              accountId: d.accountId,
              categoryId: d.categoryId,
              projectId: d.projectId,
              type: "expense",
              date: day.toISODate(),
            });
            all.push(tx);
            result = { transactionId: tx.id };
            d.next = advance(d.next);
          } else {
            if (d.reminder && Date.parse(d.reminder) <= +now) {
              if (!d.done && Date.parse(d.reminder) === +r.due!)
                result = { reminder: d.reminder };
              if (!d.repeat) delete d.reminder;
            }
            const end = d.end ?? d.deadline;
            if (d.repeat && end && Date.parse(end) <= +now) {
              for (const k of ["start", "end", "deadline", "reminder"] as const)
                if (d[k]) d[k] = advance(d[k]!);
              if (d.done) d.done = false;
            }
          }
          if (result)
            await t.recordItem.create({
              data: {
                userId,
                kind: "notifications",
                data: {
                  source: r.id,
                  title: d.title,
                  result,
                } as Prisma.InputJsonValue,
              },
            });
          const nextDue = due(d);
          await t.recordItem.update({
            where: { id: r.id },
            data: {
              data: d as Prisma.InputJsonValue,
              due:
                d.repeat && d.reminder && Date.parse(d.reminder) === +r.due!
                  ? new Date((d.end ?? d.deadline)!)
                  : nextDue,
            },
          });
          await audit(t, userId, "automation", r.id);
        }
      },
      { timeout: 20000 },
    );
}
