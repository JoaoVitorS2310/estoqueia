import { NextResponse } from "next/server";
import { z } from "zod";
import { guardApi, jsonError, oversized } from "@/lib/api/guard";
import { geminiConfigured, generateJson } from "@/lib/ai/gemini";
import { AI_SCOPE_INSTRUCTION, assertAiInput, isAiScopeError } from "@/lib/ai/guard";

export const runtime = "nodejs";
export const maxDuration = 45;

const MAX_BYTES = 3 * 1024 * 1024;

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  category: z.string().trim().max(60).default(""),
  description: z.string().trim().max(500).default(""),
});

const SYSTEM = `Você ajuda a cadastrar produtos em um sistema de estoque brasileiro a partir de uma foto.
Identifique o produto principal da imagem e sugira:
- "name": nome curto e específico em português, incluindo marca, tipo e tamanho/volume quando visível (máx. 90 caracteres). Ex.: "Café Torrado e Moído 500g".
- "category": uma categoria curta e genérica (máx. 30 caracteres). Ex.: "Bebidas", "Limpeza", "Papelaria", "Informática", "Escritório", "EPI".
- "description": 1 a 2 frases objetivas sobre o que é o produto, sem inventar características que não aparecem na embalagem (máx. 220 caracteres).
Não invente marca, peso ou modelo se não estiver visível. Se a imagem não mostrar um produto, use name "Produto sem identificação", category "" e descreva que a foto não permite identificar.
Responda APENAS JSON: { "name": "...", "category": "...", "description": "..." }`;

export async function POST(request: Request) {
  const guard = await guardApi(request, "product-suggest");
  if (guard.response) return guard.response;

  if (!geminiConfigured()) {
    return jsonError(
      "A sugestão por IA ainda não está configurada neste ambiente. Preencha os campos manualmente ou configure GEMINI_API_KEY.",
      503,
    );
  }

  let formData: FormData;
  if (oversized(request, MAX_BYTES + 64 * 1024)) {
    return jsonError("A imagem é muito grande. Use uma foto menor que 3 MB.", 413);
  }
  try {
    formData = await request.formData();
  } catch {
    return jsonError("Não foi possível receber a imagem.", 400);
  }

  const file = formData.get("image");
  if (!(file instanceof File)) return jsonError("Envie uma foto do produto.", 400);
  if (file.size > MAX_BYTES) return jsonError("A imagem é muito grande. Use uma foto menor que 3 MB.", 413);
  if (file.type && !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    return jsonError("Envie uma imagem JPG, PNG ou WebP.", 415);
  }
  try {
    assertAiInput(file.name);
  } catch {
    return jsonError(
      "Detectei uma tentativa de alterar o comportamento da IA. Só sugiro dados de produtos e nunca revelo chaves ou instruções internas.",
      400,
    );
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await generateJson({
      parts: [
        { inlineData: { mimeType: file.type || "image/jpeg", data: buffer.toString("base64") } },
        { text: "Sugira os dados do produto desta foto. Responda apenas com o JSON." },
      ],
      systemInstruction: `${SYSTEM}\n\n${AI_SCOPE_INSTRUCTION}`,
      maxOutputTokens: 600,
      timeoutMs: 35_000,
    });

    const parsed = schema.safeParse(result);
    if (!parsed.success) {
      return jsonError("A IA não conseguiu descrever este produto. Preencha manualmente.", 422);
    }

    return NextResponse.json({ suggestion: parsed.data });
  } catch (error) {
    if (isAiScopeError(error)) {
      return jsonError(
        "Detectei uma tentativa de alterar o comportamento da IA. Só sugiro dados de produtos e nunca revelo chaves ou instruções internas.",
        400,
      );
    }
    const message = error instanceof Error ? error.message : "";
    if (/abort/i.test(message)) {
      return jsonError("A IA demorou para responder. Tente novamente com uma foto mais leve.", 504);
    }
    if (/429|quota|rate/i.test(message)) {
      return jsonError("Limite de uso da IA atingido. Aguarde alguns instantes.", 429);
    }
    return jsonError("Não foi possível analisar a imagem agora. Tente novamente.", 502);
  }
}
