import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  throw new Error('GEMINI_API_KEY topilmadi. .env faylini tekshiring.');
}

const ai = new GoogleGenAI({ apiKey });

export async function askGemini(prompt: string): Promise<string> {
  const response = await ai.models.generateContent({
    model: 'gemini-3.5-flash-lite',
    contents: prompt,
  });
  return response.text ?? '';
}
