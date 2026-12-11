"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileSpreadsheet, Upload } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { useApp } from "@/components/providers/app-provider";
import { parseFile, type ParsedTable } from "@/lib/import";
import { normalizeText } from "@/lib/utils";
import type { CustomerInput } from "@/lib/types";

type Field = "name" | "document" | "phone" | "email";
const FIELDS: Array<{ key: Field; label: string; aliases: string[] }> = [
  { key: "name", label: "Nome", aliases: ["nome", "cliente", "razão social", "razao social"] },
  { key: "document", label: "CPF/CNPJ", aliases: ["cpf", "cnpj", "documento", "document"] },
  { key: "phone", label: "Telefone", aliases: ["telefone", "celular", "fone", "phone", "whatsapp"] },
  { key: "email", label: "E-mail", aliases: ["email", "e-mail", "mail"] },
];

function headerKey(value: string) {
  return normalizeText(value).replace(/[^a-z0-9]+/g, " ").trim();
}

function detect(columns: string[]): Record<Field, string> {
  const mapping = { name: "", document: "", phone: "", email: "" } as Record<Field, string>;
  const used = new Set<string>();
  for (const field of FIELDS) {
    const match = columns.find((column) => !used.has(column) && field.aliases.some((alias) => headerKey(column).includes(headerKey(alias))));
    if (match) {
      mapping[field.key] = match;
      used.add(match);
    }
  }
  if (!mapping.name) mapping.name = columns[0] ?? "";
  return mapping;
}

export function CustomerImportView() {
  const { client, refresh } = useApp();
  const router = useRouter();
  const [table, setTable] = useState<ParsedTable | null>(null);
  const [mapping, setMapping] = useState<Record<Field, string>>({ name: "", document: "", phone: "", email: "" });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const rows = useMemo<CustomerInput[]>(() => {
    if (!table) return [];
    const read = (row: Record<string, unknown>, column: string) => (column ? String(row[column] ?? "").trim() : "");
    return table.rows
      .map((row) => ({
        name: read(row, mapping.name),
        document: read(row, mapping.document) || null,
        phone: read(row, mapping.phone) || null,
        email: read(row, mapping.email) || null,
      }))
      .filter((row) => row.name.length >= 2);
  }, [table, mapping]);

  const load = async (file: File | null) => {
    if (!file) return;
    setError(null);
    setTable(null);
    try {
      const parsed = await parseFile(file);
      setTable(parsed);
      setMapping(detect(parsed.columns));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível ler o arquivo.");
    }
  };

  const commit = async () => {
    if (!rows.length) {
      toast.error("Nenhum cliente válido para importar.");
      return;
    }
    setSaving(true);
    try {
      const result = await client.importCustomers(rows);
      await refresh();
      toast.success(`${result.created} clientes importados${result.skipped ? ` · ${result.skipped} ignorados (duplicados ou sem nome)` : ""}.`);
      router.push("/clientes");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Não foi possível importar os clientes.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader backHref="/clientes" eyebrow="Clientes" title="Importar clientes" description="Envie uma planilha do sistema antigo, mapeie as colunas e confirme. Duplicados por CPF/CNPJ ou nome são ignorados." />

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><FileSpreadsheet className="size-4 text-brand-600" /> 1. Escolha o arquivo</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="rounded-xl border-2 border-dashed border-line bg-[#fbfcf8] p-6 text-center">
            <Upload className="mx-auto size-6 text-brand-600" />
            <p className="mt-2 text-[12.5px] font-bold text-ink">CSV, XLSX ou JSON</p>
            <p className="mt-1 text-[11px] text-muted-foreground">Até 8 MB e 5.000 linhas.</p>
            <Input type="file" accept=".csv,.txt,.xlsx,.xls,.json" aria-label="Arquivo de clientes" className="mx-auto mt-3 max-w-sm" onChange={(event) => void load(event.target.files?.[0] ?? null)} />
          </div>
          {error ? <p className="rounded-xl border border-[#f1cec5] bg-[#fdf0ec] px-3 py-2 text-[11.5px] text-[#8f3823]">{error}</p> : null}
        </CardContent>
      </Card>

      {table ? (
        <>
          <Card>
            <CardHeader><CardTitle className="text-base">2. Mapear colunas</CardTitle></CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {FIELDS.map((field) => (
                <div key={field.key} className="space-y-1.5">
                  <Label>{field.label}{field.key === "name" ? " *" : ""}</Label>
                  <Select value={mapping[field.key]} onChange={(event) => setMapping({ ...mapping, [field.key]: event.target.value })} aria-label={`Coluna ${field.label}`}>
                    <option value="">Não importar</option>
                    {table.columns.map((column) => <option key={column} value={column}>{column}</option>)}
                  </Select>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">3. Prévia e confirmação</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <p className="text-[11.5px] text-muted-foreground">{rows.length} clientes válidos para importar.</p>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[480px] text-[11.5px]">
                  <thead><tr className="border-b border-line text-left text-[10px] uppercase text-muted-foreground"><th className="py-2">Nome</th><th>CPF/CNPJ</th><th>Telefone</th><th>E-mail</th></tr></thead>
                  <tbody>
                    {rows.slice(0, 8).map((row, index) => (
                      <tr key={index} className="border-b border-line/60"><td className="py-2 font-semibold text-ink">{row.name}</td><td>{row.document}</td><td>{row.phone}</td><td>{row.email}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => void commit()} loading={saving} disabled={saving || !rows.length}>Importar {rows.length} clientes</Button>
                <Button variant="outline" asChild><Link href="/clientes">Cancelar</Link></Button>
              </div>
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}
