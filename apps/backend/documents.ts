import type { Request } from "express";
import { id, fileMeta, upload, fileLimit } from "../../packages/shared";
import { audit, check, type Tx } from "./domain";

const fields = {
  id: true,
  title: true,
  category: true,
  tags: true,
  archived: true,
  mime: true,
  size: true,
  createdAt: true,
  updatedAt: true,
} as const;
const signatures = {
  "image/png": "89504e470d0a1a0a",
  "image/jpeg": "ffd8ff",
  "application/pdf": "255044462d",
};
export const listDocuments = (t: Tx, userId: string) =>
  t.document.findMany({
    where: { userId },
    select: fields,
    orderBy: { createdAt: "desc" },
  });
export async function uploadDocument(t: Tx, userId: string, req: Request) {
  const { base64, mime, ...meta } = upload.parse(req.body);
  const bytes = Buffer.from(base64, "base64");
  check(bytes.length <= fileLimit, 413, "File too large");
  check(
    bytes.toString("base64") === base64 &&
      bytes.subarray(0, 8).toString("hex").startsWith(signatures[mime]),
    400,
    "Invalid file type or encoding",
  );
  // Caller has acquired the user lock, including for concurrent uploads.
  const usage = await t.document.aggregate({
    where: { userId },
    _sum: { size: true },
    _count: true,
  });
  check(
    usage._count < 500 &&
      (usage._sum.size ?? 0) + bytes.length <= 100 * 1024 * 1024,
    413,
    "Document quota exceeded",
  );
  const doc = await t.document.create({
    data: { ...meta, mime, userId, content: bytes, size: bytes.length },
    select: fields,
  });
  await audit(t, userId, "create.document", doc.id);
  return doc;
}
async function owned(t: Tx, userId: string, req: Request) {
  const where = { userId, id: id.parse(req.params.id) };
  check(
    await t.document.findFirst({ where, select: { id: true } }),
    404,
    "Unknown document",
  );
  return where;
}
export async function downloadDocument(t: Tx, userId: string, req: Request) {
  const where = await owned(t, userId, req);
  const { content, ...meta } = await t.document.findUniqueOrThrow({
    where,
    select: { ...fields, content: true },
  });
  await audit(t, userId, "download.document", where.id);
  return { ...meta, base64: Buffer.from(content).toString("base64") };
}
export async function editDocument(t: Tx, userId: string, req: Request) {
  const where = await owned(t, userId, req);
  const doc = await t.document.update({
    where,
    data: fileMeta.parse(req.body),
    select: fields,
  });
  await audit(t, userId, "update.document", where.id);
  return doc;
}
export async function deleteDocument(t: Tx, userId: string, req: Request) {
  const where = await owned(t, userId, req);
  await t.document.delete({ where, select: { id: true } });
  await audit(t, userId, "delete.document", where.id);
  return true;
}
