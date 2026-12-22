import { expect, it } from "vitest";
import type { OfficeTask } from "@shared/index";
import { agentMoods, deliveries, threads } from "../features/office/state";

const task = (
  id: string,
  agent: string,
  status: OfficeTask["status"],
  rootId?: string,
): OfficeTask => ({
  id,
  agent,
  status,
  rootId,
  text: "x",
  round: 1,
  createdAt: "",
  updatedAt: "",
});
it("shows running before waiting and offline above everything", () => {
  const result = agentMoods({
    runner: true,
    agents: ["director", "claude", "gemini"],
    tasks: [
      task("1", "claude", "waiting"),
      task("2", "claude", "running"),
      task("3", "deepseek", "queued"),
      task("4", "director", "delegated"),
      task("5", "gemini", "done"),
    ],
  });
  expect(result).toMatchObject({
    director: "watching",
    claude: "running",
    deepseek: "offline",
    gemini: "idle",
  });
});
it("groups newest-first tasks under their request in reading order", () => {
  const result = threads([
    task("b", "director", "queued"),
    task("2", "gemini", "done", "a"),
    task("1", "claude", "done", "a"),
    task("a", "director", "done"),
  ]);
  expect(result.map((r) => r.root.id)).toEqual(["a", "b"]);
  expect(result[0].steps.map((s) => s.id)).toEqual(["1", "2"]);
});
it("sends a paper only when delegated work starts or ends", () => {
  const before = [
    task("1", "gemini", "running", "a"),
    task("a", "director", "delegated"),
  ];
  const after = [
    task("2", "claude", "waiting", "a"),
    task("3", "deepseek", "failed", "a"),
    task("1", "gemini", "done", "a"),
    task("a", "director", "delegated"),
    task("c", "director", "queued"),
  ];
  expect(deliveries(before, after)).toEqual([
    { agent: "claude", back: false },
    { agent: "gemini", back: true },
  ]);
  expect(deliveries(after, after)).toEqual([]);
});
