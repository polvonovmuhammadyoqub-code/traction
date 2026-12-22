// Plain data with no imports, so office.mjs can load it without installing packages.
export type Agent = {
  id: string;
  name: string;
  /** Used above the desk. */
  short?: string;
  role: string;
  /** Instruction for the director on when to pick this agent. */
  skill: string;
  color: string;
  /** Changes files on the computer. The director's requests wait for the owner. */
  edits?: boolean;
  /** Command line program the runner looks for. */
  cli?: "claude" | "agy";
  /** OpenAI-compatible chat endpoint. */
  api?: { url: string; key: string; model: string; modelKey: string };
};

export const agents: Agent[] = [
  {
    id: "director",
    name: "Claude",
    role: "Direktor",
    skill: "",
    color: "#e07a4f",
    cli: "claude",
  },
  {
    id: "claude",
    name: "Claude Code",
    role: "Dasturchi",
    skill:
      "Edits code in the owner's project: backend, bugs, tests, refactoring.",
    color: "#d6588f",
    edits: true,
    cli: "claude",
  },
  {
    id: "antigravity",
    name: "Antigravity",
    role: "Frontend",
    skill: "Edits code in the owner's project: pages, layout, styling.",
    color: "#4285f4",
    edits: true,
    cli: "agy",
  },
  {
    id: "gemini",
    name: "Gemini",
    role: "Matn va g‘oyalar",
    skill:
      "Writes text only: drafts, translations, ideas, summaries. Cannot open files or the web.",
    color: "#22a06b",
    api: {
      url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
      key: "GEMINI_API_KEY",
      model: "gemini-3.5-flash-lite",
      modelKey: "GEMINI_MODEL",
    },
  },
  {
    id: "nemotron",
    name: "Nemotron 3 Ultra",
    short: "Nemotron",
    role: "Tahlilchi",
    skill:
      "Writes text only: long reasoning, comparing options, planning. Cannot open files or the web.",
    color: "#76b900",
    api: {
      url: "https://integrate.api.nvidia.com/v1/chat/completions",
      key: "NVIDIA_API_KEY",
      model: "nvidia/nemotron-3-ultra-550b-a55b",
      modelKey: "NVIDIA_MODEL",
    },
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    role: "Tekshiruvchi",
    skill:
      "Writes text only: algorithms, maths, reviewing code pasted into the request. Cannot open files or the web.",
    color: "#7c6cff",
    api: {
      url: "https://api.deepseek.com/chat/completions",
      key: "DEEPSEEK_API_KEY",
      model: "deepseek-flash",
      modelKey: "DEEPSEEK_MODEL",
    },
  },
  {
    id: "traction",
    name: "Traction",
    role: "Shaxsiy yordamchi",
    skill:
      "Knows the owner's plans, spending, goals and customers. Send exactly one of: 'Bugungi rejam', 'Ertangi rejam', 'Vazifalarim', 'Maqsadlarim', 'Mijozlarim', 'Loyihalarim', 'Kunlik hisobot', 'Haftalik hisobot', 'Oylik hisobot', 'Vazifa: <title>', 'Qayd: <text>', 'Ertaga soat 15:00 da <title>'. It cannot read or send Telegram or Instagram messages yet.",
    color: "#f2b134",
  },
];
