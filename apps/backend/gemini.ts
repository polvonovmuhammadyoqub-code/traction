import "dotenv/config";
import type { GoogleGenAI } from "@google/genai" with { "resolution-mode": "import" };

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const DEFAULT_TIMEOUT_MS = 10_000;

export interface AskGeminiOptions {
  systemInstruction?: string;
  model?: string;
  timeoutMs?: number;
}

let cachedKey: string | undefined;
let cachedClient: GoogleGenAI | null = null;

/** Returns whether a non-empty GEMINI_API_KEY is present in the environment. */
export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

/** Returns the configured Gemini model name or the default model. */
export function getGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
}

async function getClient(): Promise<GoogleGenAI> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY topilmadi. .env faylini tekshiring.");
  }
  if (!cachedClient || cachedKey !== apiKey) {
    const { GoogleGenAI: GoogleGenAIClient } = await import("@google/genai");
    cachedKey = apiKey;
    cachedClient = new GoogleGenAIClient({ apiKey });
  }
  return cachedClient;
}

/** Sends a prompt to Gemini using lazy client initialization and a request timeout. */
export async function askGemini(
  prompt: string,
  options: AskGeminiOptions = {},
): Promise<string> {
  const ai = await getClient();
  const model = options.model?.trim() || getGeminiModel();
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`Gemini request timed out after ${timeoutMs}ms`)),
      timeoutMs,
    );
  });

  try {
    const response = await Promise.race([
      ai.models.generateContent({
        model,
        contents: prompt,
        config: options.systemInstruction
          ? { systemInstruction: options.systemInstruction }
          : undefined,
      }),
      timeoutPromise,
    ]);
    return (response.text ?? "").trim();
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Calls Gemini and returns null on missing configuration or transient errors
 * (e.g. 503, rate limit, network, timeout) so callers can fall back safely.
 */
export async function askGeminiSafe(
  prompt: string,
  options: AskGeminiOptions = {},
): Promise<string | null> {
  if (!isGeminiConfigured()) return null;
  try {
    const reply = await askGemini(prompt, options);
    return reply || null;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.warn("Gemini fallback triggered:", message);
    return null;
  }
}
