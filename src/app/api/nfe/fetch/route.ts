import { NextResponse } from "next/server";
import { z } from "zod";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { gunzipSync } from "node:zlib";
import { guardApi, jsonError } from "@/lib/api/guard";

export const runtime = "nodejs";
export const maxDuration = 60;

const execFileAsync = promisify(execFile);

const bodySchema = z.object({
  chave: z.string().transform((v) => v.replace(/\D+/g, "")).refine((v) => v.length === 44, "A chave de acesso deve ter 44 dígitos."),
  certThumbprint: z.string().optional().nullable(),
});

function decodeXmlEntities(value: string) {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

function tag(xml: string, name: string): string | null {
  const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, "i"));
  return m ? decodeXmlEntities(m[1].trim()) : null;
}

function allTags(xml: string, name: string): string[] {
  const re = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, "gi");
  const out: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml))) out.push(m[1]);
  return out;
}

function block(xml: string, name: string): string | null {
  const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, "i"));
  return m ? m[1] : null;
}

function blocks(xml: string, name: string): string[] {
  const re = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, "gi");
  const out: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml))) out.push(m[1]);
  return out;
}

function formatCnpj(value: string | null) {
  if (!value) return null;
  const digits = value.replace(/\D+/g, "");
  if (digits.length !== 14) return value;
  return digits.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
}

function parseNfeXml(xml: string) {
  // Pode vir como nfeProc ou NFe direto
  const infNFeMatch = xml.match(/<infNFe[\s\S]*?>([\s\S]*?)<\/infNFe>/i);
  if (!infNFeMatch) return null;
  const inf = infNFeMatch[1];
  const ide = block(inf, "ide") ?? "";
  const emit = block(inf, "emit") ?? "";
  const totalBlock = block(inf, "total") ?? "";
  const icmsTot = block(totalBlock, "ICMSTot") ?? totalBlock;

  const items = blocks(inf, "det").map((det) => {
    const prod = block(det, "prod") ?? "";
    const cEAN = tag(prod, "cEAN");
    const cEANTrib = tag(prod, "cEANTrib");
    const barcodeRaw = (cEAN && !/^SEM\s*GTIN$/i.test(cEAN) ? cEAN : null) ??
      (cEANTrib && !/^SEM\s*GTIN$/i.test(cEANTrib) ? cEANTrib : null);
    const quantity = Number(tag(prod, "qCom") ?? "0") || 0;
    const unitPrice = Number(tag(prod, "vUnCom") ?? "0") || 0;
    const total = Number(tag(prod, "vProd") ?? "0") || quantity * unitPrice;
    return {
      description: tag(prod, "xProd") ?? "",
      barcode: barcodeRaw ? barcodeRaw.replace(/\D+/g, "") || barcodeRaw : null,
      ncm: tag(prod, "NCM"),
      quantity,
      unit: (tag(prod, "uCom") ?? "UN").toUpperCase().slice(0, 12),
      unitPrice,
      total,
    };
  }).filter((i) => i.description && i.quantity > 0);

  return {
    supplier: {
      name: tag(emit, "xNome") ?? tag(emit, "xFant") ?? "",
      cnpj: formatCnpj(tag(emit, "CNPJ")),
    },
    invoice: {
      number: tag(ide, "nNF") ?? "",
      issueDate: (tag(ide, "dhEmi") ?? tag(ide, "dEmi") ?? "").slice(0, 10) || null,
      total: Number(tag(icmsTot, "vNF") ?? "0") || items.reduce((s, i) => s + i.total, 0),
    },
    items,
    warnings: [] as string[],
    confidence: "alta" as const,
  };
}

async function fetchNfeXmlWithWindowsCert(chave: string, certThumbprint?: string | null) {
  const psScript = `
$ErrorActionPreference = 'Stop'
$chave = '${chave.replace(/[^0-9]/g, "")}'
$thumb = '${(certThumbprint ?? "").replace(/[^a-fA-F0-9]/g, "")}'

function Find-Cert {
  $stores = @('Cert:\\CurrentUser\\My','Cert:\\LocalMachine\\My')
  foreach ($store in $stores) {
    if (-not (Test-Path $store)) { continue }
    $items = Get-ChildItem $store -ErrorAction SilentlyContinue
    if ($thumb) {
      $match = $items | Where-Object { $_.Thumbprint -eq $thumb.ToUpper() } | Select-Object -First 1
      if ($match) { return $match }
    }
  }
  foreach ($store in $stores) {
    if (-not (Test-Path $store)) { continue }
    $items = Get-ChildItem $store -ErrorAction SilentlyContinue | Where-Object { $_.HasPrivateKey -and $_.NotAfter -gt (Get-Date) }
    # prefere e-CNPJ / NF-e / certificado com CNPJ
    $preferred = $items | Where-Object { $_.Subject -match 'CNPJ|NF-?E|NOTA|EMPRESA' } | Select-Object -First 1
    if ($preferred) { return $preferred }
    $any = $items | Select-Object -First 1
    if ($any) { return $any }
  }
  return $null
}

$cert = Find-Cert
if (-not $cert) {
  Write-Output '{"error":"NO_CERT","message":"Nenhum certificado digital com chave privada foi encontrado nesta máquina (CurrentUser/My ou LocalMachine/My)."}'
  exit 0
}

$cnpj = ''
if ($cert.Subject -match '(\\d{14})') { $cnpj = $Matches[1] }
if (-not $cnpj -and $cert.Subject -match 'CN=([^,]+)') {
  $digits = ($Matches[1] -replace '\\D','')
  if ($digits.Length -eq 14) { $cnpj = $digits }
}

$envelope = @"
<?xml version="1.0" encoding="utf-8"?>
<soap12:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:soap12="http://www.w3.org/2003/05/soap-envelope">
  <soap12:Body>
    <nfeDistDFeInteresse xmlns="http://www.portalfiscal.inf.br/nfe/wsdl/NFeDistribuicaoDFe">
      <nfeDadosMsg>
        <distDFeInt xmlns="http://www.portalfiscal.inf.br/nfe" versao="1.01">
          <tpAmb>1</tpAmb>
          <cUFAutor>91</cUFAutor>
          <CNPJ>$cnpj</CNPJ>
          <consChNFe>
            <chNFe>$chave</chNFe>
          </consChNFe>
        </distDFeInt>
      </nfeDadosMsg>
    </nfeDistDFeInteresse>
  </soap12:Body>
</soap12:Envelope>
"@

try {
  $handler = New-Object System.Net.Http.HttpClientHandler
  $handler.ClientCertificates.Add($cert) | Out-Null
  $handler.SslProtocols = [System.Security.Authentication.SslProtocols]::Tls12
  $http = New-Object System.Net.Http.HttpClient($handler)
  $http.Timeout = [TimeSpan]::FromSeconds(45)
  $content = New-Object System.Net.Http.StringContent($envelope, [System.Text.Encoding]::UTF8, 'application/soap+xml')
  $resp = $http.PostAsync('https://www1.nfe.fazenda.gov.br/NFeDistribuicaoDFe/NFeDistribuicaoDFe.asmx', $content).GetAwaiter().GetResult()
  $body = $resp.Content.ReadAsStringAsync().GetAwaiter().GetResult()
  $out = @{
    ok = $true
    status = [int]$resp.StatusCode
    certSubject = $cert.Subject
    certThumbprint = $cert.Thumbprint
    certCnpj = $cnpj
    body = $body
  }
  $out | ConvertTo-Json -Depth 4 -Compress
} catch {
  $out = @{
    ok = $false
    error = 'REQUEST_FAILED'
    message = $_.Exception.Message
    certSubject = $cert.Subject
    certThumbprint = $cert.Thumbprint
  }
  $out | ConvertTo-Json -Depth 4 -Compress
}
`;

  const { stdout } = await execFileAsync(
    "powershell.exe",
    ["-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", psScript],
    { timeout: 55000, windowsHide: true, maxBuffer: 10 * 1024 * 1024 },
  );

  const raw = stdout.trim();
  let parsed: any;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("Resposta inválida ao consultar a SEFAZ. Verifique o certificado e tente novamente.");
  }
  return parsed;
}

export async function POST(request: Request) {
  const guard = await guardApi(request, "nfe-fetch");
  if (guard.response) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Envie a chave de acesso da NF-e.", 400);
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Chave de acesso inválida.", 400);
  }

  const { chave, certThumbprint } = parsed.data;

  try {
    const result = await fetchNfeXmlWithWindowsCert(chave, certThumbprint);

    if (!result?.ok) {
      const code = result?.error;
      if (code === "NO_CERT") {
        return jsonError(
          result.message ?? "Nenhum certificado digital encontrado nesta máquina.",
          400,
        );
      }
      return jsonError(
        `Falha ao consultar a SEFAZ: ${result?.message ?? "erro desconhecido"}. Verifique o certificado da máquina e a conexão.`,
        502,
      );
    }

    const soapBody: string = String(result.body ?? "");

    // Extrai cStat e xMotivo
    const cStat = tag(soapBody, "cStat");
    const xMotivo = tag(soapBody, "xMotivo") ?? "Sem detalhe.";

    // docZip contém o XML compactado em base64 (gzip)
    const docZips = allTags(soapBody, "docZip");
    if (!docZips.length) {
      if (cStat === "138") {
        return jsonError("A SEFAZ localizou a nota, mas não retornou o XML (documento indisponível).", 404);
      }
      if (cStat === "137") {
        return jsonError("Nenhum documento localizado para esta chave na SEFAZ (pode faltar manifestação do destinatário / ciência da operação).", 404);
      }
      return jsonError(`SEFAZ retornou: ${cStat ?? "?"} - ${xMotivo}.`, 502);
    }

    // Tenta decodificar cada docZip e achar um procNFe/nfeProc
    let nfeXml: string | null = null;
    for (const dz of docZips) {
      try {
        const buf = Buffer.from(dz, "base64");
        const xml = gunzipSync(buf).toString("utf8");
        if (/<nfeProc|<NFe[\s>]/i.test(xml)) {
          nfeXml = xml;
          break;
        }
        if (!nfeXml) nfeXml = xml;
      } catch {
        // tenta sem gunzip
        try {
          const xml = Buffer.from(dz, "base64").toString("utf8");
          if (xml.includes("<NFe") || xml.includes("<nfeProc")) { nfeXml = xml; break; }
        } catch { /* ignore */ }
      }
    }

    if (!nfeXml) {
      return jsonError("A SEFAZ retornou o documento, mas não foi possível ler o XML da NF-e.", 422);
    }

    const extraction = parseNfeXml(nfeXml);
    if (!extraction || !extraction.items.length) {
      return jsonError("O XML da NF-e foi baixado, mas não consegui extrair os itens. Confira a chave ou importe o XML manualmente.", 422);
    }

    const warnings = [...extraction.warnings];
    if (result.certSubject) {
      warnings.push(`Consultado com certificado: ${String(result.certSubject).slice(0, 120)}`);
    }
    warnings.push("Dados importados do XML oficial da NF-e (SEFAZ). Confira antes de confirmar a entrada.");

    return NextResponse.json({
      extraction: { ...extraction, warnings },
      meta: {
        cStat,
        xMotivo,
        certSubject: result.certSubject ?? null,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (/timeout|timed out|ETIMEDOUT/i.test(message)) {
      return jsonError("A consulta na SEFAZ demorou demais. Tente novamente.", 504);
    }
    return jsonError(`Não foi possível consultar a NF-e: ${message || "erro desconhecido"}.`, 502);
  }
}
