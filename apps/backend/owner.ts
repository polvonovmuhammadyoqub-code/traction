import bcrypt from "bcryptjs";
import { register } from "../../packages/shared";
import { db, audit, check } from "./domain";

// Only trusted server configuration may provision a hosted owner.
export async function ensureOwner(email?: string, password?: string) {
  if (email === undefined && password === undefined) return;
  const owner = register.parse({ name: "Owner", email, password });
  const passwordHash = await bcrypt.hash(owner.password, 12);
  await db.$transaction(async (t) => {
    await t.$executeRaw`LOCK TABLE "User" IN SHARE ROW EXCLUSIVE MODE`;
    const existing = await t.user.findFirst({ select: { email: true } });
    if (existing) {
      check(existing.email === owner.email, 409, "Owner mismatch");
      return;
    }
    const user = await t.user.create({
      data: { name: owner.name, email: owner.email, passwordHash },
    });
    await audit(t, user.id, "register", user.id);
  });
}
