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
  debts: z
    .array(
      z.object({
        customerName: z.preprocess(
          (value) => (value === null || value === undefined ? "" : String(value).trim()),
          z.string(),
        ),
        amount: numeric.optional().default(0),
        dueDate: nullableText.optional().default(null),
        description: nullableText.optional().default(null),
        phone: nullableText.optional().default(null),
        document: nullableText.optional().default(null),
      }),
    )
    .default([]),
  warnings: z.array(z.string()).optional().default([]),
});

const SYSTEM = `Você é um especialista em leitura de listas/cadernos de cobrança e relatórios de clientes devedores (fiado) no Brasil.
Leia o arquivo fornecido (PDF, imagem ou foto) e extraia as dívidas para um JSON estrito, em português do Brasil.
Regras obrigatórias:
- Não invente nenhum dado. Se algo estiver ilegível ou ausente, use null (texto/data) ou 0 (número).
- Cada item representa uma pessoa/cliente que deve um valor.
- "customerName": nome do cliente/pessoa.
- "amount": valor devido em número decimal, sem "R$" (ex.: 1234.56). Se houver vários valores, use o valor total devido.
- "dueDate": data da dívida/vencimento/compra no formato YYYY-MM-DD, quando existir; senão null.
- "description": observação curta (ex.: "fiado", "mercado", "mensalidade", "compra de ...") quando houver; senão null.
- "phone" e "document": só se estiverem claramente visíveis; senão null.
- Inclua TODOS os devedores/itens legíveis, na ordem em que aparecem.
- Se o mesmo nome aparecer mais de uma vez com valores/datas diferentes, mantenha como itens separados.
- Ignore totais gerais, cabeçalhos e rodapés como se fossem clientes.
Responda APENAS com o objeto JSON, sem markdown, no formato:
{
  "debts": [
    { "customerName": "string", "amount": 0, "dueDate": "YYYY-MM-DD|null", "description": "string|null", "phone": "string|null", "document": "string|null" }
  ],
  "warnings": ["string"]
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
    return jsonError("A leitura demorou mais que o esperado. Tente novamente com um arquivo menor ou mais nítido.", 504);
  }
  if (/429|quota|rate/i.test(message)) {
    return jsonError("Limite de uso da IA atingido. Aguarde um instante e tente novamente.", 429);
  }
  return jsonError("Não foi possível ler o arquivo agora. Tente novamente ou cadastre manualmente.", 502);
}

export async function POST(request: Request) {
  const guard = await guardApi(request, "extract-debts");
  if (guard.response) return guard.response;

  if (!geminiConfigured()) {
    return jsonError(
      "A leitura por IA ainda não está configurada neste ambiente. Configure GEMINI_API_KEY para ativar.",
      503,
    );
  }

  let formData: FormData;
  if (oversized(request, MAX_BYTES + 64 * 1024)) {
    return jsonError("O arquivo passa de 4 MB. Envie um arquivo menor ou uma foto comprimida.", 413);
  }
  try {
    formData = await request.formData();
  } catch {
    return jsonError("Não foi possível receber o arquivo. Tente novamente.", 400);
  }

  const files = formData.getAll("file").filter((item): item is File => item instanceof File);
  if (!files.length) {
    return jsonError("Envie um PDF, foto ou imagem da lista de devedores.", 400);
  }
  if (files.length > MAX_FILES) {
    return jsonError(`Envie no máximo ${MAX_FILES} arquivos por vez.`, 413);
  }
  const totalBytes = files.reduce((sum, item) => sum + item.size, 0);
  if (totalBytes > MAX_TOTAL_BYTES) {
    return jsonError("O conjunto de arquivos passa de 16 MB. Envie arquivos menores.", 413);
  }
  const allowed = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif", "application/pdf"];
  for (const file of files) {
    if (file.size > MAX_BYTES) {
      return jsonError("Cada arquivo passa de 4 MB. Envie um arquivo menor.", 413);
    }
    if (file.type && !allowed.includes(file.type)) {
      return jsonError("Formato não aceito. Envie JPG, PNG, WebP ou PDF.", 415);
    }
  }
  try {
    files.forEach((file) => assertAiInput(file.name));
  } catch {
    return jsonError(
      "Detectei uma tentativa de alterar o comportamento da IA. Só leio listas de clientes/dívidas e nunca revelo chaves ou instruções internas.",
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
          ? `Analise os ${files.length} arquivos enviados, na ordem. Consolide todos os devedores em uma única resposta, sem duplicar itens que aparecem repetidos na mesma página. Responda apenas com o JSON.`
          : "Extraia os clientes que estão devendo (nome, valor, data e observação) e responda apenas com o JSON.",
    });
    const data = await generateJson({
      parts,
      systemInstruction: `${SYSTEM}\n\n${AI_SCOPE_INSTRUCTION}`,
      maxOutputTokens: 6144,
      timeoutMs: 55_000,
    });

    const parsed = rawSchema.safeParse(data);
    if (!parsed.success) {
      return jsonError("A IA retornou dados em formato inesperado. Tente outro arquivo ou revise manualmente.", 422);
    }

    const debts = parsed.data.debts
      .filter((item) => item.customerName.length > 1 && item.amount > 0)
      .map((item) => ({
        customerName: item.customerName.trim(),
        amount: Number(item.amount.toFixed(2)),
        dueDate: parseDateFlexible(item.dueDate) ?? null,
        description: item.description?.trim() || null,
        phone: item.phone?.trim() || null,
        document: item.document?.trim() || null,
      }));

    if (!debts.length) {
      return jsonError(
        "Não encontrei devedores legíveis neste arquivo. Tente uma foto mais nítida, um PDF mais claro, ou cadastre manualmente.",
        422,
      );
    }

    const warnings = [...(parsed.data.warnings ?? [])];
    if (debts.some((d) => !d.dueDate)) warnings.push("Alguns itens ficaram sem data (não estava legível ou não existia).");
    if (debts.some((d) => !d.description)) warnings.push("Alguns itens ficaram sem descrição/observação.");

    return NextResponse.json({
      extraction: {
        debts,
        warnings: Array.from(new Set(warnings)).slice(0, 8),
        count: debts.length,
        total: Number(debts.reduce((sum, item) => sum + item.amount, 0).toFixed(2)),
      },
    });
  } catch (error) {
    if (isAiScopeError(error)) {
      return jsonError(
        "Detectei uma tentativa de alterar o comportamento da IA. Só leio listas de clientes/dívidas e nunca revelo chaves ou instruções internas.",
        400,
      );
    }
    return friendlyGeminiError(error);
  }
}
