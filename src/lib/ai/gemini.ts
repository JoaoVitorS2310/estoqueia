import { GoogleGenAI } from "@google/genai";
import { assertAiOutput } from "@/lib/ai/guard";

const API_KEY =
  process.env.GEMINI_API_KEY ??
  process.env.GOOGLE_API_KEY ??
  process.env.GOOGLE_GENERATIVE_AI_API_KEY ??
  "";

const MODEL = process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite";

export function geminiConfigured() {
  return Boolean(API_KEY);
}

export function geminiModel() {
  return MODEL;
}

export function getGemini() {
  if (!API_KEY) throw new Error("GEMINI_NOT_CONFIGURED");
  return new GoogleGenAI({ apiKey: API_KEY });
}

export type GeminiInputPart =
  | { text: string }
  | { inlineData: { mimeType: string; data: string } };

export function parseJsonResponse(text: string): unknown {
  const trimmed = text.trim();
  const withoutFence = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    return JSON.parse(withoutFence);
  } catch {
    const start = withoutFence.indexOf("{");
    const end = withoutFence.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(withoutFence.slice(start, end + 1));
    }
    throw new Error("A IA não retornou um JSON válido.");
  }
}

export async function generateJson(input: {
  parts: GeminiInputPart[];
  systemInstruction: string;
  maxOutputTokens?: number;
  timeoutMs?: number;
}): Promise<unknown> {
  const ai = getGemini();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), input.timeoutMs ?? 60_000);

  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: [{ role: "user", parts: input.parts }],
      config: {
        systemInstruction: input.systemInstruction,
        responseMimeType: "application/json",
        temperature: 0.1,
        maxOutputTokens: input.maxOutputTokens ?? 4096,
        abortSignal: controller.signal,
      },
    });

    const text = response.text;
    if (!text) throw new Error("A IA não retornou conteúdo.");
    assertAiOutput(text);
    return parseJsonResponse(text);
  } finally {
    clearTimeout(timeout);
  }
}
