import { NextResponse } from "next/server";
import Papa from "papaparse";
import { guardApi, jsonError } from "@/lib/api/guard";

export const runtime = "nodejs";

const MAX_CHARS = 4_000_000;

function normalizeSheetUrl(input: string) {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    throw new Error("Informe um link válido da planilha.");
  }
  if (!["https:", "http:"].includes(url.protocol)) {
    throw new Error("O link precisa começar com https://.");
  }
  if (!["docs.google.com", "spreadsheets.google.com"].includes(url.hostname)) {
    throw new Error("Por segurança, aceitamos apenas links do Google Sheets.");
  }

  const idMatch = url.pathname.match(/\/spreadsheets\/(?:u\/\d+\/)?d\/([a-zA-Z0-9_-]+)/);
  if (!idMatch) throw new Error("Este link não parece ser de uma planilha do Google Sheets.");

  const gid =
    url.searchParams.get("gid") ??
    (url.hash ? new URLSearchParams(url.hash.replace("#", "")).get("gid") : null);

  if (url.pathname.includes("/export") || url.pathname.endsWith("/gviz/tq")) {
    return url;
  }

  const exportUrl = new URL(`https://docs.google.com/spreadsheets/d/${idMatch[1]}/export`);
  exportUrl.searchParams.set("format", "csv");
  if (gid) exportUrl.searchParams.set("gid", gid);
  return exportUrl;
}

export async function POST(request: Request) {
  const guard = await guardApi(request, "import-sheets");
  if (guard.response) return guard.response;

  let body: { url?: string };
  try {
    body = (await request.json()) as { url?: string };
  } catch {
    return jsonError("Envie o link da planilha.", 400);
  }

  const rawUrl = body.url?.trim();
  if (!rawUrl) return jsonError("Cole o link da planilha compartilhada.", 400);

  let exportUrl: URL;
  try {
    exportUrl = normalizeSheetUrl(rawUrl);
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Link inválido.", 400);
  }

  try {
    const response = await fetch(exportUrl, {
      redirect: "follow",
      signal: AbortSignal.timeout(15_000),
      headers: { "User-Agent": "Estoqueia/1.0 (importacao)" },
      cache: "no-store",
    });

    if (!response.ok) {
      return jsonError(
        "Não foi possível abrir a planilha. Confira se o compartilhamento está como “qualquer pessoa com o link”.",
        422,
      );
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (!/text\/csv|text\/plain|application\/octet-stream/i.test(contentType)) {
      return jsonError(
        "A planilha não retornou CSV. Compartilhe como “qualquer pessoa com o link” ou exporte em CSV.",
        422,
      );
    }

    const declaredSize = Number(response.headers.get("content-length") ?? "0");
    if (Number.isFinite(declaredSize) && declaredSize > MAX_CHARS) {
      return jsonError("A planilha é grande demais para importar de uma vez. Divida em partes.", 413);
    }

    const text = await response.text();
    if (text.length > MAX_CHARS) {
      return jsonError("A planilha é grande demais para importar de uma vez. Divida em partes.", 413);
    }
    if (/<html/i.test(text.slice(0, 200))) {
      return jsonError(
        "O Google pediu login para abrir esta planilha. Ajuste o compartilhamento para leitura por link.",
        422,
      );
    }

    const parsed = Papa.parse<Record<string, string>>(text, {
      header: true,
      skipEmptyLines: "greedy",
      transformHeader: (header) => header.trim(),
    });

    const columns = (parsed.meta.fields ?? []).filter(Boolean);
    const rows = (parsed.data ?? []).filter((row) =>
      Object.values(row).some((value) => String(value ?? "").trim().length > 0),
    );

    if (!columns.length || !rows.length) {
      return jsonError("A primeira linha da planilha precisa ter os títulos das colunas e ao menos uma linha de dados.", 422);
    }
    if (rows.length > 5000) {
      return jsonError("A planilha tem mais de 5.000 linhas. Divida a importação em partes.", 413);
    }

    return NextResponse.json({
      columns,
      rows: rows.slice(0, 5000),
      total: rows.length,
      source: "Google Sheets",
    });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      return jsonError("O Google demorou para responder. Tente novamente.", 504);
    }
    return jsonError("Não foi possível ler a planilha compartilhada.", 502);
  }
}
