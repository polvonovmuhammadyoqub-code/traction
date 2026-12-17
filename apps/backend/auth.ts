import { Router } from "express";
import { z } from "zod";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { randomBytes, createHash } from "node:crypto";
import { rateLimit } from "express-rate-limit";
import { login, register, refresh, id } from "../../packages/shared";
import { db, Tx, check, audit, lock } from "./domain";
const secret = z.string().min(32).parse(process.env.JWT_SECRET);
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
const denied = { error: { code: "LIMIT", message: "Try again later" } };
export const limiter = (limit: number) =>
  rateLimit({ windowMs: 60000, limit, message: denied });
export const auth = Router();
async function issue(
  t: Tx,
  userId: string,
  family?: string,
  expires = new Date(Date.now() + 30 * 86400000),
) {
  const refreshToken = randomBytes(32).toString("hex");
  const s = await t.session.create({
    data: { userId, family, expires, digest: digest(refreshToken) },
  });
  await audit(t, userId, family ? "refresh" : "login", s.id);
  return {
    accessToken: jwt.sign({ sub: userId, sid: s.id }, secret, {
      expiresIn: "15m",
      issuer: "nexora",
    }),
    refreshToken,
    sessionId: s.id,
  };
}
auth.post("/auth/register", limiter(5), async (req, res) => {
  const policy = process.env.REGISTRATION_MODE ??
    (process.env.NODE_ENV === "production" ? "closed" : "local");
  check(policy === "local", 403, "Registration closed");
  const { email, password, name } = register.parse(req.body);
  const passwordHash = await bcrypt.hash(password, 12);
  const data = await db.$transaction(async (t) => {
    await t.$executeRaw`LOCK TABLE "User" IN SHARE ROW EXCLUSIVE MODE`;
    check(
      process.env.SINGLE_USER === "false" || !(await t.user.count()),
      403,
      "Registration closed",
    );
    const u = await t.user.create({ data: { email, passwordHash, name } });
    await audit(t, u.id, "register", u.id);
    return issue(t, u.id);
  });
  res.status(201).json({ data });
});
const dummy = bcrypt.hashSync(randomBytes(24).toString("hex"), 12);
auth.post("/auth/login", limiter(10), async (req, res) => {
  const { email, password } = login.parse(req.body);
  const u = await db.user.findUnique({ where: { email } });
  const valid = await bcrypt.compare(password, u?.passwordHash ?? dummy);
  check(u && valid, 401, "Invalid credentials");
  res.json({ data: await db.$transaction((t) => issue(t, u.id)) });
});
auth.post("/auth/refresh", limiter(30), async (req, res) => {
  const hash = digest(refresh.parse(req.body).refreshToken);
  const data = await db.$transaction(async (t) => {
    const s = await t.session.findUnique({ where: { digest: hash } });
    if (!s || s.expires <= new Date()) return null;
    await lock(t, s.userId);
    const retired = await t.session.updateMany({
      where: { id: s.id, userId: s.userId, revoked: false },
      data: { revoked: true },
    });
    if (!retired.count) {
      await t.session.updateMany({
        where: { family: s.family, userId: s.userId },
        data: { revoked: true },
      });
      await audit(t, s.userId, "replay", s.id);
      return null;
    }
    return issue(t, s.userId, s.family, s.expires);
  });
  check(data, 401, "Invalid refresh token");
  res.json({ data });
});
auth.use(async (req, res, next) => {
  let claims;
  try {
    claims = jwt.verify(
      req.headers.authorization?.match(/^Bearer (.+)$/)?.[1] ?? "",
      secret,
      { algorithms: ["HS256"], issuer: "nexora" },
    );
  } catch {
    check(false, 401, "Authentication required");
  }
  check(
    typeof claims === "object" && claims.sub && claims.sid,
    401,
    "Invalid token",
  );
  const s = await db.session.findFirst({
    where: {
      id: claims.sid,
      userId: claims.sub,
      revoked: false,
      expires: { gt: new Date() },
    },
  });
  check(s, 401, "Session expired");
  res.locals.uid = s.userId;
  res.locals.sid = s.id;
  next();
});
auth.get("/sessions", async (_, res) => {
  res.json({
    data: await db.session.findMany({
      where: {
        userId: res.locals.uid,
        revoked: false,
        expires: { gt: new Date() },
      },
      select: { id: true, createdAt: true, expires: true },
    }),
  });
});
auth.delete("/sessions/:id", async (req, res) => {
  const userId = res.locals.uid;
  await db.$transaction(async (t) => {
    await lock(t, userId);
    const s = await t.session.findFirst({
      where: { id: id.parse(req.params.id), userId },
    });
    check(s, 404, "Unknown session");
    await t.session.updateMany({
      where: { userId, family: s.family },
      data: { revoked: true },
    });
    await audit(t, userId, "logout", s.id);
  });
  res.json({ data: true });
});
