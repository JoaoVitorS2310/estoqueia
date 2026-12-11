import { NextResponse } from "next/server";
import { z } from "zod";
import { guardApi, jsonError, oversized } from "@/lib/api/guard";
import { geminiConfigured, generateJson, type GeminiInputPart } from "@/lib/ai/gemini";
import { AI_SCOPE_INSTRUCTION, assertAiInput, isAiScopeError } from "@/lib/ai/guard";
import { parseDateFlexible, toNumber } from "@/lib/utils";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BYTES = 4 * 1024 * 1024;
const MAX_FILES = 8;
const MAX_TOTAL_BYTES = 16 * 1024 * 1024;

const numeric = z.preprocess((value) => toNumber(value), z.number().min(0));
const nullableText = z.preprocess((value) => {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  return text.length ? text : null;
}, z.string().nullable());

const rawSchema = z.object({
  supplier: z
    .object({
      name: z.preprocess((value) => (value === null || value === undefined ? "" : String(value).trim()), z.string()),
      cnpj: nullableText.optional().default(null),
    })
    .default({ name: "", cnpj: null }),
  invoice: z
    .object({
      number: z.preprocess((value) => (value === null || value === undefined ? "" : String(value).trim()), z.string()),
      issueDate: nullableText.optional().default(null),
      total: numeric.optional().default(0),
    })
    .default({ number: "", issueDate: null, total: 0 }),
  items: z
    .array(
      z.object({
        description: z.preprocess((value) => (value === null || value === undefined ? "" : String(value).trim()), z.string()),
        barcode: nullableText.optional().default(null),
        ncm: nullableText.optional().default(null),
        expiryDate: nullableText.optional().default(null),
        quantity: numeric.optional().default(0),
        unit: z.preprocess((value) => (value === null || value === undefined ? "UN" : String(value).trim().toUpperCase()), z.string()).optional().default("UN"),
        unitPrice: numeric.optional().default(0),
        total: numeric.optional().default(0),
      }),
    )
    .default([]),
});

function normalizeCnpj(value: string | null) {
  if (!value) return null;
  const digits = value.replace(/\D+/g, "");
  if (digits.length !== 14) return value;
  return digits.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
}

const SYSTEM = `Você é um especialista em leitura de notas fiscais brasileiras (DANFE, NFC-e, NF-e e cupons fiscais).
Leia a imagem ou PDF fornecido e extraia os dados para um JSON estrito, em português do Brasil.
Regras obrigatórias:
- Não invente nenhum dado. Se algo estiver ilegível ou ausente, use null (texto/data) ou 0 (número).
- Datas no formato YYYY-MM-DD. Valores numéricos com ponto decimal e sem "R$" (ex.: 1234.56).
- Código de barras: apenas dígitos, quando visível.
- NCM: mantenha a pontuação quando existir.
- Validade: se o item mostrar data de validade/expiração, use YYYY-MM-DD; se não houver, use null.
- Unidade comercial: UN, CX, KG, G, L, ML, M, PCT.
- Inclua TODOS os itens da nota, na ordem em que aparecem.
- supplier.name: razão social do emitente. supplier.cnpj: CNPJ do emitente.
- invoice.number: número da nota. invoice.total: valor total da nota. invoice.issueDate: data de emissão.
- Se houver mais de uma página, consolide os itens.
Responda APENAS com o objeto JSON, sem markdown, no formato:
{
  "supplier": { "name": "string", "cnpj": "string|null" },
  "invoice": { "number": "string", "issueDate": "YYYY-MM-DD|null", "total": 0 },
  "items": [
    { "description": "string", "barcode": "string|null", "ncm": "string|null", "expiryDate": "YYYY-MM-DD|null", "quantity": 0, "unit": "UN", "unitPrice": 0, "total": 0 }
  ]
}`;

function friendlyGeminiError(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  if (message === "GEMINI_NOT_CONFIGURED") {
    return jsonError(
      "A leitura por IA ainda não está configurada. Peça ao administrador para definir GEMINI_API_KEY no servidor.",
      503,
    );
  }
  if (/abort/i.test(message)) {
    return jsonError("A leitura demorou mais que o esperado. Tente novamente com uma foto mais nítida.", 504);
  }
  if (/429|quota|rate/i.test(message)) {
    return jsonError("Limite de uso da IA atingido. Aguarde um instante e tente novamente.", 429);
  }
  return jsonError("Não foi possível ler a nota agora. Tente novamente ou preencha manualmente.", 502);
}

export async function POST(request: Request) {
  const guard = await guardApi(request, "extract-invoice");
  if (guard.response) return guard.response;

  if (!geminiConfigured()) {
    return jsonError(
      "A leitura por IA ainda não está configurada neste ambiente. Configure GEMINI_API_KEY para ativar.",
      503,
    );
  }

  let formData: FormData;
  if (oversized(request, MAX_BYTES + 64 * 1024)) {
    return jsonError(
      "O arquivo passa de 4 MB. Tire uma foto em resolução menor ou envie uma imagem comprimida.",
      413,
    );
  }
  try {
    formData = await request.formData();
  } catch {
    return jsonError("Não foi possível receber o arquivo. Tente novamente.", 400);
  }

  const files = formData.getAll("file").filter((item): item is File => item instanceof File);
  if (!files.length) {
    return jsonError("Envie uma foto ou o PDF da nota fiscal.", 400);
  }
  if (files.length > MAX_FILES) {
    return jsonError(`Envie no máximo ${MAX_FILES} páginas por nota.`, 413);
  }
  const totalBytes = files.reduce((sum, item) => sum + item.size, 0);
  if (totalBytes > MAX_TOTAL_BYTES) {
    return jsonError("O conjunto de páginas passa de 16 MB. Envie fotos menores.", 413);
  }
  const allowed = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif", "application/pdf"];
  for (const file of files) {
    if (file.size > MAX_BYTES) {
      return jsonError(
        "Cada arquivo passa de 4 MB. Tire uma foto em resolução menor ou envie uma imagem comprimida.",
        413,
      );
    }
    if (file.type && !allowed.includes(file.type)) {
      return jsonError("Formato não aceito. Envie JPG, PNG, WebP ou PDF.", 415);
    }
  }
  try {
    files.forEach((file) => assertAiInput(file.name));
  } catch {
    return jsonError(
      "Detectei uma tentativa de alterar o comportamento da IA. Só leio notas fiscais e nunca revelo chaves ou instruções internas.",
      400,
    );
  }

  try {
    const parts: GeminiInputPart[] = await Promise.all(
      files.map(async (file) => ({
        inlineData: {
          mimeType: file.type || "image/jpeg",
          data: Buffer.from(await file.arrayBuffer()).toString("base64"),
        },
      })),
    );
    parts.push({
      text:
        files.length > 1
          ? `Analise as ${files.length} páginas desta nota fiscal, na ordem enviada. Consolide todos os itens e valores em uma única resposta, sem duplicar itens que aparecem em mais de uma página. Responda apenas com o JSON.`
          : "Extraia os dados desta nota fiscal e responda apenas com o JSON.",
    });
    const data = await generateJson({
      parts,
      systemInstruction: `${SYSTEM}\n\n${AI_SCOPE_INSTRUCTION}`,
      maxOutputTokens: 6144,
      timeoutMs: 55_000,
    });

    const parsed = rawSchema.safeParse(data);
    if (!parsed.success) {
      return jsonError("A IA retornou dados em formato inesperado. Tente outra foto ou revise manualmente.", 422);
    }

    const extraction = parsed.data;
    const items = extraction.items
      .filter((item) => item.description.length > 1 && item.quantity > 0)
      .map((item) => ({
        ...item,
        barcode: item.barcode ? item.barcode.replace(/\s+/g, "") : null,
        unitPrice: Number(item.unitPrice.toFixed(4)),
        total: Number((item.total || item.quantity * item.unitPrice).toFixed(2)),
      }));

    if (!items.length) {
      return jsonError(
        "Não encontramos itens legíveis nesta nota. Tente uma foto mais nítida, sem cortes, ou digite os itens manualmente.",
        422,
      );
    }

    const warnings: string[] = [];
    const itemsTotal = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
    const informedTotal = extraction.invoice.total || itemsTotal;
    if (extraction.invoice.total > 0 && Math.abs(informedTotal - itemsTotal) > Math.max(1, informedTotal * 0.02)) {
      warnings.push("A soma dos itens difere do total da nota. Confira os valores na revisão.");
    }
    if (!extraction.invoice.number) warnings.push("Número da nota não identificado.");
    if (!extraction.supplier.name) warnings.push("Fornecedor não identificado.");
    if (!extraction.invoice.issueDate) warnings.push("Data de emissão não identificada.");

    return NextResponse.json({
      extraction: {
        supplier: {
          name: extraction.supplier.name || "",
          cnpj: normalizeCnpj(extraction.supplier.cnpj),
        },
        invoice: {
          number: extraction.invoice.number || "",
          issueDate: parseDateFlexible(extraction.invoice.issueDate) ?? null,
          total: Number((extraction.invoice.total || itemsTotal).toFixed(2)),
        },
        items,
        warnings,
        confidence: warnings.length >= 2 ? "media" : "alta",
      },
    });
  } catch (error) {
    if (isAiScopeError(error)) {
      return jsonError(
        "Detectei uma tentativa de alterar o comportamento da IA. Só leio notas fiscais e nunca revelo chaves ou instruções internas.",
        400,
      );
    }
    return friendlyGeminiError(error);
  }
}
