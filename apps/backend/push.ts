import { createECDH, hkdfSync } from "node:crypto";
import type { Request } from "express";
import type { Prisma } from "@prisma/client";
import webpush from "web-push";
import { pushSubscription } from "../../packages/shared";
import { Tx, db } from "./domain";

const kind = "push";
const maxDevices = 10;

/** Derived from JWT_SECRET, so there is no extra key to configure or store. */
export function vapid() {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw Error("JWT_SECRET is missing");
  const curve = createECDH("prime256v1");
  const key = Buffer.from(
    hkdfSync("sha256", secret, "", "nexora web push", 32),
  );
  curve.setPrivateKey(key);
  return {
    publicKey: curve.getPublicKey().toString("base64url"),
    privateKey: key.toString("base64url"),
  };
}

const devices = (t: Tx, userId: string) =>
  t.recordItem.findMany({
    where: { userId, kind },
    orderBy: { createdAt: "desc" },
  });
const endpoint = (value: string) => ({
  data: { path: ["endpoint"], equals: value },
});

export const pushView = async (t: Tx, userId: string) => ({
  key: vapid().publicKey,
  devices: (await devices(t, userId)).length,
});

export async function pushAdd(t: Tx, userId: string, req: Request) {
  const data = pushSubscription.parse(req.body);
  await t.recordItem.deleteMany({
    where: { userId, kind, ...endpoint(data.endpoint) },
  });
  await t.recordItem.create({
    data: { userId, kind, data: data as Prisma.InputJsonValue },
  });
  const old = (await devices(t, userId)).slice(maxDevices).map((r) => r.id);
  await t.recordItem.deleteMany({ where: { userId, id: { in: old } } });
  return true;
}

export async function pushRemove(t: Tx, userId: string, req: Request) {
  const value = pushSubscription.shape.endpoint.parse(req.body?.endpoint);
  await t.recordItem.deleteMany({
    where: { userId, kind, ...endpoint(value) },
  });
  return true;
}

/** Sends to every device and forgets devices that unsubscribed. */
export async function notify(
  userId: string,
  message: { title: string; body: string; url: string },
) {
  let sent = 0;
  for (const row of await devices(db, userId)) {
    const subscription = pushSubscription.parse(row.data);
    try {
      await webpush.sendNotification(subscription, JSON.stringify(message), {
        vapidDetails: {
          subject: "https://github.com/polvonovmuhammadyoqub-code/traction",
          ...vapid(),
        },
        TTL: 12 * 3600,
        timeout: 10_000,
      });
      sent++;
    } catch (error) {
      const status = (error as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410)
        await db.recordItem.deleteMany({ where: { id: row.id, userId } });
      else console.warn("Push failed", status ?? "network");
    }
  }
  return sent;
}
