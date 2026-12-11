"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Check,
  CheckCircle2,
  CloudDownload,
  Download,
  FileJson,
  FileSpreadsheet,
  FileUp,
  FolderUp,
  Info,
  Layers,
  Link2,
  ListChecks,
  Loader2,
  RefreshCw,
  Sparkles,
  Table2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/page-header";
import { Stepper } from "@/components/app/stepper";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { useApp, useAppData } from "@/components/providers/app-provider";
import {
  IMPORT_FIELDS,
  TEMPLATE_CSV,
  buildValidations,
  detectMapping,
  duplicateCount,
  emptyMapping,
  parseFile,
  sampleRows,
  type ParsedTable,
} from "@/lib/import";
import { downloadBlob } from "@/lib/files";
import { downloadCsv, reportFilename } from "@/lib/export";
import { formatCurrency, formatNumber } from "@/lib/utils";
import type {
  DuplicateStrategy,
  ImportCommitResult,
  ImportValidation,
} from "@/lib/types";
import type { ImportMapping } from "@/lib/validations";
import { cn } from "@/lib/utils";

const STEPS = ["Origem", "Colunas", "Validação", "Duplicados", "Pronto"];

const STRATEGIES: Array<{
  value: DuplicateStrategy;
  title: string;
  text: string;
  tone: string;
}> = [
  {
    value: "update",
    title: "Atualizar cadastro e saldo",
    text: "O produto existente recebe os novos dados e o saldo passa a ser o da planilha (gera um ajuste).",
    tone: "Recomendado para migração",
  },
  {
    value: "sum",
    title: "Somar ao saldo atual",
    text: "Mantém o saldo que já existe e registra uma entrada com a quantidade da planilha.",
    tone: "Para complementar estoque",
  },
  {
    value: "ignore",
    title: "Ignorar duplicados",
    text: "Só cadastra produtos novos. Quem já existe fica exatamente como está.",
    tone: "Mais conservador",
  },
];

type Source = "file" | "sheets" | "sample";

export function ImportWizard() {
  const data = useAppData();
  const { client, refresh } = useApp();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState(0);
  const [source, setSource] = useState<Source>("file");
  const [parsed, setParsed] = useState<ParsedTable | null>(null);
  const [mapping, setMapping] = useState<ImportMapping>(emptyMapping);
  const [validations, setValidations] = useState<ImportValidation[]>([]);
  const [filter, setFilter] = useState<"todas" | "prontas" | "erros" | "duplicadas">("todas");
  const [strategy, setStrategy] = useState<DuplicateStrategy>("update");
  const [result, setResult] = useState<ImportCommitResult | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [sheetsLoading, setSheetsLoading] = useState(false);
  const [sheetUrl, setSheetUrl] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [setupError, setSetupError] = useState<string | null>(null);

  const validRows = useMemo(() => validations.filter((row) => !row.errors.length), [validations]);
  const errorRows = useMemo(() => validations.filter((row) => row.errors.length), [validations]);
  const duplicated = useMemo(() => duplicateCount(validations), [validations]);
  const newRows = validRows.length - duplicated;
  const categoryCount = useMemo(() => {
    const known = new Set(data.categories.map((category) => category.name.toLowerCase()));
    return new Set(
      validRows
        .map((row) => row.data.category?.toLowerCase().trim())
        .filter((name): name is string => typeof name === "string" && name.length > 0 && !known.has(name)),
    ).size;
  }, [validRows, data.categories]);

  const filteredRows = useMemo(() => {
    if (filter === "prontas") return validations.filter((row) => !row.errors.length && !row.duplicateOf);
    if (filter === "erros") return errorRows;
    if (filter === "duplicadas") return validations.filter((row) => !row.errors.length && row.duplicateOf);
    return validations;
  }, [filter, validations, errorRows]);

  const acceptParsed = (table: ParsedTable, origin: string) => {
    if (!table.rows.length) {
      setSetupError("Nenhuma linha de dados encontrada. Verifique se a primeira linha tem os títulos das colunas.");
      return;
    }
    if (table.rows.length > 5000) {
      setSetupError("A planilha tem mais de 5.000 linhas. Divida a importação em partes.");
      return;
    }
    if (!table.columns.length) {
      setSetupError("Não foi possível identificar as colunas do arquivo.");
      return;
    }
    setSetupError(null);
    setParsed({ ...table, source: origin });
    setMapping(detectMapping(table.columns));
    setValidations([]);
    setResult(null);
    setStep(1);
  };

  const handleFiles = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setAnalyzing(true);
    setSetupError(null);
    try {
      const table = await parseFile(file);
      acceptParsed(table, table.source);
    } catch (error) {
      setSetupError(error instanceof Error ? error.message : "Não foi possível ler o arquivo.");
    } finally {
      setAnalyzing(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const loadSheets = async () => {
    const url = sheetUrl.trim();
    if (!url) {
      setSetupError("Cole o link da planilha compartilhada.");
      return;
    }
    setSheetsLoading(true);
    setSetupError(null);
    try {
      const response = await fetch("/api/import/sheets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const json = (await response.json()) as {
        columns?: string[];
        rows?: Record<string, unknown>[];
        source?: string;
        total?: number;
        error?: string;
      };
      if (!response.ok) throw new Error(json.error ?? "Não foi possível ler a planilha.");
      acceptParsed(
        {
          columns: json.columns ?? [],
          rows: json.rows ?? [],
          source: `${json.source ?? "Google Sheets"}${json.total ? ` · ${json.total} linhas` : ""}`,
        },
        json.source ?? "Google Sheets",
      );
    } catch (error) {
      setSetupError(error instanceof Error ? error.message : "Falha ao carregar a planilha.");
    } finally {
      setSheetsLoading(false);
    }
  };

  const goToValidation = () => {
    if (!parsed) return;
    if (!mapping.name) {
      setSetupError("Mapeie pelo menos a coluna do nome do produto.");
      return;
    }
    setSetupError(null);
    const found = buildValidations(parsed.rows, mapping, data.products);
    setValidations(found);
    setFilter("todas");
    setStep(2);
  };

  const goToDuplicates = () => {
    if (!validRows.length) {
      setSetupError("Nenhuma linha válida para importar. Corrija os erros na planilha e tente de novo.");
      return;
    }
    setSetupError(null);
    setStep(3);
  };

  const commit = async () => {
    setCommitting(true);
    setSetupError(null);
    try {
      const items = validRows.map((row) => ({
        name: row.data.name,
        sku: row.data.sku || null,
        barcode: row.data.barcode,
        quantity: row.data.quantity,
        cost: row.data.cost,
        price: row.data.price,
        category: row.data.category,
        expiry: row.data.expiry,
        unit: row.data.unit,
        minStock: row.data.minStock,
        duplicate: Boolean(row.duplicateOf),
      }));
      const response = await client.importProducts(items, strategy);
      await refresh();
      setResult(response);
      setStep(4);
      toast.success("Importação concluída.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Não foi possível importar agora.";
      setSetupError(message);
      toast.error(message);
    } finally {
      setCommitting(false);
    }
  };

  const reset = () => {
    setStep(0);
    setSource("file");
    setParsed(null);
    setMapping(emptyMapping());
    setValidations([]);
    setResult(null);
    setFilter("todas");
    setStrategy("update");
    setSetupError(null);
    setSheetUrl("");
  };

  const downloadTemplate = () => {
    downloadBlob(new Blob([`\uFEFF${TEMPLATE_CSV}`], { type: "text/csv;charset=utf-8" }), "modelo-importacao-estoqueia.csv");
    toast.success("Modelo CSV baixado.");
  };

  const errorReport = () => {
    if (!result?.errors.length) return;
    type CommitError = ImportCommitResult["errors"][number];
    downloadCsv(
      reportFilename("erros-importacao"),
      [
        { header: "Linha", value: (row: CommitError) => row.row },
        { header: "Erro", value: (row: CommitError) => row.message },
      ],
      result.errors,
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        backHref="/produtos"
        eyebrow="Entradas"
        title="Importar estoque"
        description="Traga a planilha do sistema antigo. Você mapeia as colunas, confere cada linha e decide o que fazer com duplicados antes de confirmar."
        actions={
          <>
            <Button variant="outline" onClick={downloadTemplate}>
              <Download className="size-4" /> Modelo CSV
            </Button>
            {step > 0 ? (
              <Button variant="ghost" onClick={reset}>
                <RefreshCw className="size-4" /> Recomeçar
              </Button>
            ) : null}
          </>
        }
      />

      <Card className="p-4">
        <Stepper steps={STEPS} current={step} />
      </Card>

      {setupError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-[#f1cec5] bg-[#fdf0ec] px-3.5 py-3 text-[12.5px] leading-relaxed text-[#8f3823]"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <span className="flex-1">{setupError}</span>
          <button onClick={() => setSetupError(null)} aria-label="Fechar aviso">
            <X className="size-3.5" />
          </button>
        </div>
      ) : null}

      {step === 0 ? (
        <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
          <Card>
            <CardHeader>
              <CardTitle>De onde vêm os dados?</CardTitle>
              <p className="text-[11.5px] text-muted-foreground">
                Arquivo próprio, planilha compartilhada ou dados de exemplo para testar o fluxo.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2 sm:grid-cols-3">
                {[
                  { id: "file" as const, label: "Arquivo", icon: FolderUp, hint: "CSV, XLSX ou JSON" },
                  { id: "sheets" as const, label: "Planilha online", icon: Link2, hint: "Google Sheets" },
                  { id: "sample" as const, label: "Dados de exemplo", icon: Sparkles, hint: "Testar o fluxo" },
                ].map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => {
                      setSource(option.id);
                      setSetupError(null);
                    }}
                    className={cn(
                      "flex flex-col items-start gap-1 rounded-xl border px-3 py-3 text-left transition",
                      source === option.id
                        ? "border-brand-500 bg-brand-50/60 ring-2 ring-brand-500/10"
                        : "border-line bg-white hover:border-brand-200",
                    )}
                    aria-pressed={source === option.id}
                  >
                    <option.icon className={cn("size-4", source === option.id ? "text-brand-700" : "text-muted-foreground")} />
                    <span className="text-[12px] font-bold text-ink">{option.label}</span>
                    <span className="text-[10px] text-muted-foreground">{option.hint}</span>
                  </button>
                ))}
              </div>

              {source === "file" ? (
                <div>
                  <label
                    htmlFor="import-file"
                    onDragOver={(event) => {
                      event.preventDefault();
                      setDragOver(true);
                    }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={(event) => {
                      event.preventDefault();
                      setDragOver(false);
                      void handleFiles(event.dataTransfer.files);
                    }}
                    className={cn(
                      "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-10 text-center transition",
                      dragOver
                        ? "border-brand-500 bg-brand-50"
                        : "border-line bg-[#fbfcf8] hover:border-brand-300 hover:bg-[#f7faf3]",
                    )}
                  >
                    <span className="grid size-12 place-items-center rounded-2xl bg-white text-brand-600 shadow-sm">
                      {analyzing ? <Loader2 className="size-5 animate-spin" /> : <Upload className="size-5" />}
                    </span>
                    <span className="text-[13px] font-bold text-ink">
                      {analyzing ? "Lendo o arquivo…" : "Arraste o arquivo ou toque para escolher"}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      CSV, XLSX, XLS ou JSON · até 5.000 linhas
                    </span>
                    <input
                      ref={fileInputRef}
                      id="import-file"
                      type="file"
                      accept=".csv,.xlsx,.xls,.json,text/csv,application/json"
                      className="sr-only"
                      onChange={(event) => void handleFiles(event.target.files)}
                    />
                  </label>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-[10px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1"><FileSpreadsheet className="size-3" /> CSV / Excel</span>
                    <span className="inline-flex items-center gap-1"><FileJson className="size-3" /> JSON</span>
                    <span className="inline-flex items-center gap-1"><Info className="size-3" /> Primeira linha com títulos</span>
                  </div>
                </div>
              ) : null}

              {source === "sheets" ? (
                <div className="space-y-2.5">
                  <Label htmlFor="sheet-url">Link da planilha do Google Sheets</Label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Input
                      id="sheet-url"
                      value={sheetUrl}
                      onChange={(event) => setSheetUrl(event.target.value)}
                      placeholder="https://docs.google.com/spreadsheets/d/…"
                      inputMode="url"
                      autoComplete="off"
                    />
                    <Button onClick={() => void loadSheets()} loading={sheetsLoading} disabled={!sheetUrl.trim()}>
                      <CloudDownload className="size-4" /> Ler planilha
                    </Button>
                  </div>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    No Google Sheets, use <strong className="font-semibold text-ink">Compartilhar → Qualquer pessoa com o link</strong>{" "}
                    (leitor). A primeira aba é lida como CSV — a primeira linha precisa ter os títulos das colunas.
                  </p>
                </div>
              ) : null}

              {source === "sample" ? (
                <div className="space-y-3">
                  <div className="rounded-xl border border-[#d9e5cf] bg-[#f5faec] p-3.5">
                    <p className="flex items-center gap-1.5 text-[12px] font-bold text-ink">
                      <Sparkles className="size-3.5 text-brand-700" /> 6 produtos de exemplo
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#5b6a54]">
                      Café, luvas, detergente, papel A4, cabo HDMI e álcool em gel — com um item já
                      existente no catálogo para você ver a etapa de duplicados.
                    </p>
                  </div>
                  <Button
                    onClick={() => {
                      const rows = sampleRows();
                      acceptParsed(
                        {
                          columns: Object.keys(rows[0]),
                          rows,
                          source: "Dados de exemplo",
                        },
                        "Dados de exemplo",
                      );
                    }}
                  >
                    <Table2 className="size-4" /> Usar dados de exemplo
                  </Button>
                </div>
              ) : null}
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Antes de importar</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <ul className="space-y-2.5">
                  {[
                    "Primeira linha com o título de cada coluna.",
                    "Uma linha por produto — sem totais ou linhas em branco no meio.",
                    "Quantidade, custo e preço podem usar vírgula ou ponto.",
                    "Validade em dd/mm/aaaa ou aaaa-mm-dd.",
                    "SKU, código de barras ou nome identificam duplicados.",
                  ].map((tip) => (
                    <li key={tip} className="flex items-start gap-2 text-[11.5px] leading-relaxed text-[#4d5b54]">
                      <Check className="mt-0.5 size-3.5 shrink-0 text-brand-600" strokeWidth={3} />
                      {tip}
                    </li>
                  ))}
                </ul>
                <div className="mt-3 rounded-xl bg-[#f7f8f4] px-3 py-2.5 text-[10.5px] leading-relaxed text-muted-foreground">
                  O modo demonstração mantém os produtos neste navegador. Nada é enviado para fora.
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Atalhos</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5 pt-0">
                <Link href="/produtos/novo" className="flex items-center justify-between rounded-lg px-2 py-2 text-[12px] font-semibold text-ink hover:bg-[#f3f6ef]">
                  Cadastrar um produto <ArrowRight className="size-3.5 text-muted-foreground" />
                </Link>
                <Link href="/notas/nova" className="flex items-center justify-between rounded-lg px-2 py-2 text-[12px] font-semibold text-ink hover:bg-[#f3f6ef]">
                  Entrada por foto de nota <ArrowRight className="size-3.5 text-muted-foreground" />
                </Link>
                <Link href="/ajuda#importar" className="flex items-center justify-between rounded-lg px-2 py-2 text-[12px] font-semibold text-ink hover:bg-[#f3f6ef]">
                  Como preparar a planilha <ArrowRight className="size-3.5 text-muted-foreground" />
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      ) : null}

      {step === 1 && parsed ? (
        <div className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
          <Card>
            <CardHeader className="flex-row items-start justify-between gap-3">
              <div>
                <CardTitle>Mapeie as colunas</CardTitle>
                <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                  {parsed.source}
                  {parsed.fileName ? ` · ${parsed.fileName}` : ""} · {formatNumber(parsed.rows.length)} linhas ·{" "}
                  {parsed.columns.length} colunas
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={reset}>
                Trocar arquivo
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {IMPORT_FIELDS.map((field) => {
                const ignoreCount = 0;
                return (
                  <div
                    key={field.field}
                    className="grid gap-2 rounded-xl border border-line/80 bg-[#fcfdfa] p-3 sm:grid-cols-[1fr_1.1fr] sm:items-center"
                  >
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-[12px] font-bold text-ink">
                        {field.label}
                        {field.required ? (
                          <span className="text-[10px] font-bold text-[#a63f27]">obrigatório</span>
                        ) : null}
                      </p>
                      <p className="text-[10.5px] leading-relaxed text-muted-foreground">{field.hint}</p>
                    </div>
                    <Select
                      value={mapping[field.field] ?? ""}
                      onChange={(event) =>
                        setMapping((current) => ({ ...current, [field.field]: event.target.value }))
                      }
                      aria-label={`Coluna de ${field.label}`}
                      className={cn(
                        "h-9 text-[12px]",
                        field.required && !mapping[field.field] && "border-[#e6b3a8]",
                      )}
                    >
                      <option value="">— não usar —</option>
                      {parsed.columns.map((column) => (
                        <option key={column} value={column}>
                          {column || `Coluna sem título ${ignoreCount + 1}`}
                        </option>
                      ))}
                    </Select>
                  </div>
                );
              })}
              <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                <Button variant="outline" onClick={() => setStep(0)}>
                  Voltar
                </Button>
                <Button onClick={goToValidation}>
                  <ListChecks className="size-4" /> Validar {formatNumber(parsed.rows.length)} linhas
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="h-fit">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Prévia do arquivo</CardTitle>
              <p className="text-[11px] text-muted-foreground">Primeiras 5 linhas como estão na origem</p>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="scroll-thin -mx-1 overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-[11px]">
                  <thead>
                    <tr className="border-b border-line">
                      {parsed.columns.slice(0, 6).map((column) => (
                        <th key={column} className="whitespace-nowrap px-2 py-2 text-[9px] font-bold uppercase tracking-wide text-muted-foreground">
                          {column || "—"}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {parsed.rows.slice(0, 5).map((row, index) => (
                      <tr key={index} className="border-b border-line/60 last:border-0">
                        {parsed.columns.slice(0, 6).map((column) => (
                          <td key={column} className="max-w-[130px] truncate px-2 py-1.5 text-muted-foreground">
                            {row[column] instanceof Date
                              ? (row[column] as Date).toLocaleDateString("pt-BR")
                              : String(row[column] ?? "")}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-2 text-[10px] text-muted-foreground">
                Mostrando {Math.min(6, parsed.columns.length)} de {parsed.columns.length} colunas.
              </p>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { label: "Linhas lidas", value: validations.length, tone: "default" },
              { label: "Prontas para importar", value: validRows.length - duplicated, tone: "success" },
              { label: "Duplicadas", value: duplicated, tone: "warning" },
              { label: "Com erro", value: errorRows.length, tone: "danger" },
            ].map((item) => (
              <Card key={item.label} className="p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.06em] text-muted-foreground">{item.label}</p>
                <p
                  className={cn(
                    "num mt-1 text-2xl font-extrabold leading-none",
                    item.tone === "success" && "text-[#1c7a45]",
                    item.tone === "warning" && "text-[#9a620f]",
                    item.tone === "danger" && "text-[#a63f27]",
                    item.tone === "default" && "text-ink",
                  )}
                >
                  {formatNumber(item.value)}
                </p>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader className="flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <CardTitle>Validação linha a linha</CardTitle>
                <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                  Linhas com erro não entram. Duplicadas seguem para a próxima etapa.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: "todas" as const, label: "Todas", count: validations.length },
                  { id: "prontas" as const, label: "Prontas", count: validRows.length - duplicated },
                  { id: "duplicadas" as const, label: "Duplicadas", count: duplicated },
                  { id: "erros" as const, label: "Erros", count: errorRows.length },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10.5px] font-semibold transition",
                      filter === tab.id
                        ? "border-brand-600 bg-brand-600 text-white"
                        : "border-line bg-white text-muted-foreground hover:text-ink",
                    )}
                  >
                    {tab.label}
                    <span className={cn("rounded-full px-1", filter === tab.id ? "bg-white/20" : "bg-[#f1f4ed]")}>
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {filteredRows.length === 0 ? (
                <div className="px-4 py-10 text-center">
                  <BadgeCheck className="mx-auto size-6 text-muted-foreground" />
                  <p className="mt-2 text-sm font-semibold text-ink">Nada nesta categoria</p>
                  <p className="text-[11px] text-muted-foreground">Troque o filtro para ver as outras linhas.</p>
                </div>
              ) : (
                <>
                  <div className="hidden md:block">
                    <table className="w-full text-left text-[11.5px]">
                      <thead>
                        <tr className="border-y border-line bg-[#fafbf7]">
                          {["Linha", "Produto", "Qtd.", "Custo", "Preço", "Categoria", "Situação"].map((header) => (
                            <th key={header} className="px-3 py-2 text-[9px] font-bold uppercase tracking-[0.06em] text-muted-foreground">
                              {header}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {filteredRows.slice(0, 120).map((row) => (
                          <tr
                            key={row.index}
                            className={cn(
                              "border-b border-line/60 last:border-0",
                              row.errors.length ? "bg-[#fdf8f6]" : row.duplicateOf ? "bg-[#fdfbf2]" : "",
                            )}
                          >
                            <td className="num px-3 py-2 font-mono text-[10px] text-muted-foreground">{row.index + 2}</td>
                            <td className="max-w-[240px] px-3 py-2">
                              <p className="truncate font-semibold text-ink">
                                {row.data.name || <span className="font-normal text-[#a63f27]">sem nome</span>}
                              </p>
                              {row.data.sku ? (
                                <p className="font-mono text-[9px] uppercase text-muted-foreground">{row.data.sku}</p>
                              ) : null}
                              {row.errors.length || row.warnings.length ? (
                                <ul className="mt-0.5 space-y-0.5">
                                  {row.errors.map((message) => (
                                    <li key={message} className="text-[9.5px] leading-snug text-[#a63f27]">• {message}</li>
                                  ))}
                                  {row.warnings.map((message) => (
                                    <li key={message} className="text-[9.5px] leading-snug text-[#8a5a12]">• {message}</li>
                                  ))}
                                </ul>
                              ) : null}
                            </td>
                            <td className="num px-3 py-2 text-[11px] text-ink">{formatNumber(row.data.quantity)}</td>
                            <td className="num px-3 py-2 text-[11px] text-muted-foreground">{formatCurrency(row.data.cost)}</td>
                            <td className="num px-3 py-2 text-[11px] text-muted-foreground">{formatCurrency(row.data.price)}</td>
                            <td className="px-3 py-2 text-[11px] text-muted-foreground">{row.data.category ?? "—"}</td>
                            <td className="px-3 py-2">
                              {row.errors.length ? (
                                <Badge variant="danger">Erro</Badge>
                              ) : row.duplicateOf ? (
                                <Badge variant="warning">
                                  {row.duplicateOf === "existing" ? "Já existe" : "Repetida no arquivo"}
                                </Badge>
                              ) : (
                                <Badge variant="success">Pronta</Badge>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="divide-y divide-line md:hidden">
                    {filteredRows.slice(0, 60).map((row) => (
                      <div key={row.index} className="px-4 py-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-[12.5px] font-semibold text-ink">
                              {row.data.name || "Sem nome"}
                            </p>
                            <p className="font-mono text-[9px] uppercase text-muted-foreground">
                              linha {row.index + 2} {row.data.sku ? `· ${row.data.sku}` : ""}
                            </p>
                          </div>
                          {row.errors.length ? (
                            <Badge variant="danger">Erro</Badge>
                          ) : row.duplicateOf ? (
                            <Badge variant="warning">Duplicada</Badge>
                          ) : (
                            <Badge variant="success">Pronta</Badge>
                          )}
                        </div>
                        <p className="num mt-1 text-[10.5px] text-muted-foreground">
                          {formatNumber(row.data.quantity)} un · {formatCurrency(row.data.cost)} custo ·{" "}
                          {formatCurrency(row.data.price)} venda
                        </p>
                        {row.errors.length || row.warnings.length ? (
                          <ul className="mt-1 space-y-0.5">
                            {row.errors.map((message) => (
                              <li key={message} className="text-[10px] leading-snug text-[#a63f27]">• {message}</li>
                            ))}
                            {row.warnings.map((message) => (
                              <li key={message} className="text-[10px] leading-snug text-[#8a5a12]">• {message}</li>
                            ))}
                          </ul>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </>
              )}
              {filteredRows.length > 120 ? (
                <p className="border-t border-line bg-[#fbfcf8] px-4 py-2 text-[10px] text-muted-foreground">
                  Mostrando as primeiras 120 linhas de {filteredRows.length} neste filtro. Todas serão processadas.
                </p>
              ) : null}
            </CardContent>
          </Card>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => setStep(1)}>
                Voltar ao mapeamento
              </Button>
              {errorRows.length ? (
                <Button variant="ghost" onClick={errorReport}>
                  <Download className="size-4" /> Baixar linhas com erro
                </Button>
              ) : null}
            </div>
            <Button onClick={goToDuplicates} disabled={!validRows.length}>
              Continuar <ArrowRight className="size-4" />
            </Button>
          </div>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
          <Card>
            <CardHeader>
              <CardTitle>O que fazer com os duplicados?</CardTitle>
              <p className="text-[11.5px] text-muted-foreground">
                {duplicated > 0
                  ? `${duplicated} ${duplicated === 1 ? "linha já existe" : "linhas já existem"} no catálogo ou se repetem no arquivo.`
                  : "Nenhum duplicado encontrado — os produtos entram como novos."}
              </p>
            </CardHeader>
            <CardContent className="space-y-2">
              {STRATEGIES.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setStrategy(option.value)}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition",
                    strategy === option.value
                      ? "border-brand-500 bg-brand-50/50 ring-2 ring-brand-500/10"
                      : "border-line bg-white hover:border-brand-200",
                  )}
                  aria-pressed={strategy === option.value}
                >
                  <span
                    className={cn(
                      "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border",
                      strategy === option.value ? "border-brand-600 bg-brand-600 text-white" : "border-[#c9d1c6] bg-white",
                    )}
                  >
                    {strategy === option.value ? <Check className="size-3" strokeWidth={3} /> : null}
                  </span>
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-[13px] font-bold text-ink">{option.title}</span>
                      <span className="rounded-full bg-[#f1f4ed] px-1.5 py-0.5 text-[8.5px] font-bold uppercase tracking-wide text-muted-foreground">
                        {option.tone}
                      </span>
                    </span>
                    <span className="mt-1 block text-[11.5px] leading-relaxed text-muted-foreground">{option.text}</span>
                  </span>
                </button>
              ))}
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Resumo da importação</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 pt-0 text-[12px]">
                {[
                  { label: "Produtos novos", value: newRows },
                  {
                    label:
                      strategy === "ignore"
                        ? "Duplicados ignorados"
                        : strategy === "sum"
                          ? "Duplicados com saldo somado"
                          : "Duplicados atualizados",
                    value: duplicated,
                  },
                  { label: "Linhas com erro (fora)", value: errorRows.length },
                  { label: "Categorias novas", value: categoryCount },
                ].map((item) => (
                  <div key={item.label} className="flex items-center justify-between gap-3 border-b border-line/60 pb-1.5 last:border-0">
                    <span className="text-muted-foreground">{item.label}</span>
                    <span className="num font-bold text-ink">{formatNumber(item.value)}</span>
                  </div>
                ))}
                <div className="rounded-xl bg-[#f7f8f4] px-3 py-2.5 text-[10.5px] leading-relaxed text-muted-foreground">
                  O saldo entra como movimentação de “Importação de estoque”, com histórico por produto.
                </div>
              </CardContent>
            </Card>

            <div className="flex flex-col gap-2">
              <Button size="lg" onClick={() => void commit()} loading={committing}>
                <FileUp className="size-4" /> Importar {formatNumber(validRows.length)} produtos
              </Button>
              <Button variant="ghost" onClick={() => setStep(2)} disabled={committing}>
                Voltar à validação
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {step === 4 && result ? (
        <div className="space-y-4">
          <Card className="overflow-hidden">
            <div className="relative overflow-hidden bg-brand-700 px-5 py-8 text-white sm:px-8">
              <div className="pointer-events-none absolute inset-0 hero-grid opacity-30" />
              <div className="pointer-events-none absolute -right-10 -top-16 size-56 rounded-full bg-lime/20 blur-3xl" />
              <div className="relative flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-lime text-ink">
                    <CheckCircle2 className="size-6" />
                  </span>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-lime">Importação concluída</p>
                    <h2 className="mt-1 text-2xl font-extrabold leading-tight tracking-[-0.03em]">
                      {formatNumber(result.imported + result.updated)} produtos no estoque
                    </h2>
                    <p className="mt-1 text-[12px] leading-relaxed text-white/65">
                      {formatNumber(result.imported)} criados · {formatNumber(result.updated)} atualizados ·{" "}
                      {formatNumber(result.ignored)} ignorados
                      {result.errors.length ? ` · ${result.errors.length} com erro` : ""}
                    </p>
                  </div>
                </div>
                <Button asChild variant="lime">
                  <Link href="/produtos">Ver produtos <ArrowRight className="size-4" /></Link>
                </Button>
              </div>
            </div>
            <CardContent className="grid gap-3 p-4 sm:grid-cols-3">
              {[
                { label: "Criados", value: result.imported, tone: "text-[#1c7a45]" },
                { label: "Atualizados", value: result.updated, tone: "text-brand-700" },
                { label: "Ignorados", value: result.ignored, tone: "text-[#9a620f]" },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-line bg-[#fbfcf8] p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">{item.label}</p>
                  <p className={cn("num mt-1 text-xl font-extrabold", item.tone)}>{formatNumber(item.value)}</p>
                </div>
              ))}
              {result.errors.length ? (
                <div className="sm:col-span-3">
                  <div className="rounded-xl border border-[#f1cec5] bg-[#fdf0ec] p-3.5">
                    <p className="flex items-center gap-1.5 text-[12px] font-bold text-[#8f3823]">
                      <AlertTriangle className="size-3.5" /> {result.errors.length} linhas não entraram
                    </p>
                    <ul className="mt-1.5 space-y-0.5">
                      {result.errors.slice(0, 6).map((error) => (
                        <li key={`${error.row}-${error.message}`} className="text-[11px] leading-relaxed text-[#8f3823]/80">
                          Linha {error.row}: {error.message}
                        </li>
                      ))}
                    </ul>
                    <Button size="sm" variant="outline" className="mt-2 bg-white" onClick={errorReport}>
                      <Download className="size-3.5" /> Baixar relatório de erros
                    </Button>
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>

          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { href: "/produtos", icon: Layers, title: "Revisar catálogo", text: "Ajuste preços, fotos e estoque mínimo." },
              { href: "/movimentacoes", icon: ListChecks, title: "Conferir movimentações", text: "Veja o histórico criado pela importação." },
              { href: "/notas/nova", icon: Sparkles, title: "Próxima entrada por foto", text: "Fotografe a nota e deixe a IA ler os itens." },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group flex items-start gap-3 rounded-2xl border border-line bg-white p-4 shadow-soft transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-pop"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 transition group-hover:bg-brand-600 group-hover:text-white">
                  <item.icon className="size-4" />
                </span>
                <span>
                  <span className="block text-[12.5px] font-bold text-ink">{item.title}</span>
                  <span className="mt-0.5 block text-[11px] leading-relaxed text-muted-foreground">{item.text}</span>
                </span>
              </Link>
            ))}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" onClick={reset}>
              <RefreshCw className="size-4" /> Importar outro arquivo
            </Button>
            <Button asChild variant="ghost">
              <Link href="/dashboard">Voltar ao dashboard</Link>
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
