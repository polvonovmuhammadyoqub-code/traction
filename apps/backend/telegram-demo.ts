import { randomUUID } from "node:crypto";
import { safe } from "../../packages/shared";

// Isolated demo per test session. No credentials, network or database access.
export function telegramDemo() {
  const inbox = [
    {
      id: "demo-1",
      sender: "Demo mijoz",
      text: "Sayt uchun 200 USD taklif qilaman.",
    },
  ];
  let active = true;
  let lastSync: string | null = null;
  let error: string | null = null;
  const history: string[] = [];
  const drafts = new Map<string, { recipient: string; text: string }>();
  function requireAccess() {
    if (!active) throw Error("Demo revoked");
  }
  return {
    status: () => ({
      mode: "demo",
      connected: false,
      active,
      scope: ["demo.read", "demo.draft"],
      lastSync,
      error,
      history: [...history],
      retention: "session",
    }),
    sync() {
      requireAccess();
      lastSync = new Date().toISOString();
      history.push(lastSync);
      return structuredClone(inbox);
    },
    draft(messageId: string, text: string) {
      requireAccess();
      const message = inbox.find((m) => m.id === messageId);
      if (!message) {
        error = "Unknown fixture";
        throw Error(error);
      }
      const id = randomUUID(),
        draft = { recipient: message.sender, text: safe.parse(text) };
      drafts.set(id, draft);
      return { id, ...draft };
    },
    confirm(id: string) {
      requireAccess();
      const draft = drafts.get(id);
      if (!draft) throw Error("No pending draft");
      drafts.delete(id);
      return { ...draft, simulated: true, sent: false };
    },
    clear() {
      drafts.clear();
      inbox.length = 0;
      history.length = 0;
      lastSync = null;
      error = null;
    },
    revoke() {
      this.clear();
      active = false;
    },
  };
}
