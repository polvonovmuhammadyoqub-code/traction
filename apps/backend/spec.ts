import { writeFileSync, mkdirSync } from "node:fs";
import { z } from "zod";
import {
  fileInfo,
  fileMeta,
  upload,
  login,
  register,
  refresh,
  profile,
  message,
  officeSend,
  pushSubscription,
  officeClaim,
  officeResult,
  schemas,
  readable,
  Kind,
  kinds,
  period,
  date,
  id,
} from "../../packages/shared";
const paths: Record<string, Record<string, unknown>> = {};
function schema(s: z.ZodType) {
  const json = z.toJSONSchema(s, { io: "input" });
  delete json.$schema;
  return json;
}
const error = {
  description: "Error",
  content: {
    "application/json": {
      schema: {
        type: "object",
        properties: {
          error: {
            type: "object",
            properties: {
              code: { type: "string" },
              message: { type: "string" },
            },
          },
        },
      },
    },
  },
};
const components: Record<string, unknown> = {};
for (const kind of readable) {
  const fields = kinds.includes(kind as Kind)
    ? schema(schemas[kind as Kind])
    : { type: "object" };
  components[kind] = {
    type: "object",
    required: ["id", "kind", "data", "createdAt", "updatedAt"],
    properties: {
      id: schema(id),
      kind: { const: kind },
      data: fields,
      createdAt: { type: "string", format: "date-time" },
      updatedAt: { type: "string", format: "date-time" },
    },
  };
}
function result(path: string, method: string) {
  if (method === "delete") return { type: "boolean" };
  if (path.startsWith("auth/"))
    return schema(
      z.object({
        sessionId: id,
        accessToken: z.string(),
        refreshToken: z.string(),
      }),
    );
  if (path === "me") return schema(profile.extend({ id, email: z.email() }));
  if (path === "health" || path === "ready") return { type: "string" };
  if (path === "sessions")
    return schema(
      z.array(
        z.object({
          id,
          createdAt: z.iso.datetime(),
          expires: z.iso.datetime(),
        }),
      ),
    );
  if (path === "documents")
    return schema(method === "get" ? z.array(fileInfo) : fileInfo);
  if (path === "documents/{id}")
    return schema(
      method === "get" ? fileInfo.extend({ base64: z.string() }) : fileInfo,
    );
  if (path === "import") return schema(z.object({ count: z.int() }));
  if (
    path === "records/chat" ||
    path === "agent" ||
    path.startsWith("records/")
  ) {
    const item = {
      $ref:
        "#/components/schemas/" +
        (path === "agent" ? "chat" : path.split("/")[1]),
    };
    return method === "get" && !path.includes("{id}")
      ? { type: "array", items: item }
      : item;
  }
  if (path === "activity") return { type: "array", items: { type: "object" } };
  return { type: "object" };
}
function add(
  path: string,
  method = "get",
  body?: z.ZodType,
  query: Record<string, z.ZodType> = {},
  open = false,
) {
  const parameters = Object.entries(query).map(([name, v]) => ({
    in: "query",
    name,
    schema: schema(v),
  })) as unknown[];
  if (path === "agent")
    parameters.push({
      in: "header",
      name: "Idempotency-Key",
      required: false,
      schema: schema(id),
    });
  if (path.includes("{id}"))
    parameters.push({
      in: "path",
      name: "id",
      required: true,
      schema: schema(id),
    });
  const content =
    path === "openapi.json"
      ? { "application/json": { schema: { type: "object" } } }
      : path.endsWith(".csv")
        ? { "text/csv": { schema: { type: "string" } } }
        : {
            "application/json": {
              schema: {
                type: "object",
                required: ["data"],
                properties: { data: result(path, method) },
              },
            },
          };
  (paths["/" + path] ??= {})[method] = {
    summary: method.toUpperCase() + " " + path,
    security: open ? [] : [{ bearer: [] }],
    parameters,
    requestBody: body
      ? {
          required: true,
          content: { "application/json": { schema: schema(body) } },
        }
      : undefined,
    responses: {
      [path === "auth/register" ? 201 : 200]: {
        description: "Success",
        content,
      },
      default: error,
    },
  };
}
for (const path of ["health", "ready", "openapi.json"])
  add(path, "get", undefined, {}, true);
for (const [path, s] of Object.entries({ login, register, refresh }))
  add("auth/" + path, "post", s, {}, true);
for (const path of ["me", "sessions", "export", "transactions.csv"]) add(path);
add("sessions/{id}", "delete");
add("me", "put", profile);
add("me", "delete", z.object({ confirm: z.literal("DELETE") }));
const paging = { page: z.int().positive(), limit: z.int().min(1).max(100) };
add("activity", "get", undefined, { ...paging, target: id });
add("reports", "get", undefined, { period, date, projectId: id });
add("schedule", "get", undefined, { date });
add("import", "post", z.object({ csv: z.string() }));
add("documents");
add("documents", "post", upload);
add("documents/{id}");
add("documents/{id}", "put", fileMeta);
add("documents/{id}", "delete");
add("agent", "post", message);
add("agent/{id}/confirm", "post");
add("agent/{id}/undo", "post", z.strictObject({ recordId: id }));
add("startups");
add("daily-report", "post");
add("push");
add("push", "post", pushSubscription);
add("push/remove", "post", pushSubscription.pick({ endpoint: true }));
add("push/test", "post");
add("office");
add("office", "post", officeSend);
add("office/claim", "post", officeClaim);
add("office/{id}/approve", "post");
add("office/{id}/cancel", "post");
add("office/{id}/result", "post", officeResult);
for (const kind of readable) {
  const path = "records/" + kind;
  add(path, "get", undefined, {
    ...paging,
    q: z.string(),
    projectId: id,
    categoryId: id,
    accountId: id,
    from: date,
    to: date,
  });
  add(path + "/{id}");
  add(path + "/{id}", "delete");
  if (kinds.includes(kind as Kind)) {
    add(path, "post", schemas[kind as Kind]);
    add(path + "/{id}", "put", schemas[kind as Kind]);
  }
}
mkdirSync("docs", { recursive: true });
writeFileSync(
  "docs/openapi.yaml",
  JSON.stringify(
    {
      openapi: "3.1.0",
      info: { title: "NEXORA OS", version: "1.0.0" },
      servers: [{ url: "/api/v1" }],
      components: {
        schemas: components,
        securitySchemes: {
          bearer: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
        },
      },
      paths,
    },
    null,
    2,
  ) + "\n",
);
console.log(Object.values(paths).flatMap(Object.keys).length, "operations");
