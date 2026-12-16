import { db, save, rows } from "./domain";
async function seed() {
  const u = await db.user.findUniqueOrThrow({
    where: { email: "demo@example.invalid" },
  });
  await db.$transaction(async (t) => {
    const all = await rows(t, u.id);
    if (all.length) return;
    await save(t, u.id, all, "accounts", {
      title: "Demo wallet",
      currency: "UZS",
      type: "wallet",
    });
    await save(t, u.id, all, "goals", {
      title: "Read a book",
      period: "month",
    });
    await save(t, u.id, all, "tasks", { title: "Visit library" });
  });
}
seed().finally(() => db.$disconnect());
