"use client";

import Link from "next/link";
import {
  ArrowLeftRight,
  Building2,
  CalendarDays,
  ChevronLeft,
  FileText,
  Hash,
  Package,
  ReceiptText,
  ShieldCheck,
} from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/app/empty-state";
import { MovementBadge } from "@/components/app/status-badges";
import { ProductThumb } from "@/components/app/product-thumb";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAppData } from "@/components/providers/app-provider";
import { formatCurrency, formatDate, formatDateTime, formatNumber } from "@/lib/utils";
import type { InvoiceStatus } from "@/lib/types";

const STATUS_LABEL: Record<InvoiceStatus, string> = {
  confirmed: "Confirmada",
  processing: "Processando",
  error: "Com erro",
};

const STATUS_VARIANT: Record<InvoiceStatus, "success" | "warning" | "danger"> = {
  confirmed: "success",
  processing: "warning",
  error: "danger",
};

export function InvoiceDetailView({ id }: { id: string }) {
  const data = useAppData();
  const invoice = data.invoices.find((item) => item.id === id);

  if (!invoice) {
    return (
      <div className="space-y-5">
        <PageHeader backHref="/notas" title="Nota não encontrada" />
        <Card className="p-4">
          <EmptyState
            icon={<ReceiptText className="size-5" />}
            title="Essa nota não está no histórico"
            description="Ela pode ter sido removida ou o link está incorreto. Confira a lista de notas registradas."
            action={
              <Button asChild variant="outline">
                <Link href="/notas">Voltar para notas</Link>
              </Button>
            }
          />
        </Card>
      </div>
    );
  }

  const items = data.invoiceItems.filter((item) => item.invoiceId === invoice.id);
  const movements = data.movements.filter((movement) => movement.invoiceId === invoice.id);
  const attachments = invoice.fileUrls?.length
    ? invoice.fileUrls
    : invoice.fileUrl
      ? [invoice.fileUrl]
      : [];

  return (
    <div className="space-y-5">
      <PageHeader
        backHref="/notas"
        eyebrow="Nota fiscal de entrada"
        title={`NF ${invoice.number}`}
        description={`${invoice.supplierName}${invoice.supplierCnpj ? ` · ${invoice.supplierCnpj}` : ""} · registrada em ${formatDateTime(invoice.createdAt)}`}
        actions={
          <>
            <Badge variant={STATUS_VARIANT[invoice.status]} className="h-7 px-3 text-[11px]">
              {STATUS_LABEL[invoice.status]}
            </Badge>
            <Button asChild variant="outline">
              <Link href="/notas/nova">
                <ReceiptText className="size-4" /> Nova nota
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { label: "Total da nota", value: formatCurrency(invoice.total), icon: ReceiptText },
              { label: "Itens", value: formatNumber(items.length), icon: Package },
              { label: "Data de emissão", value: formatDate(invoice.issueDate), icon: CalendarDays },
            ].map((item) => (
              <Card key={item.label} className="p-4">
                <div className="flex items-start justify-between">
                  <p className="text-[10px] font-bold uppercase tracking-[0.07em] text-muted-foreground">{item.label}</p>
                  <item.icon className="size-4 text-muted-foreground" />
                </div>
                <p className="num mt-1.5 text-xl font-extrabold text-ink">{item.value}</p>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle>Itens da nota</CardTitle>
              <p className="text-[11px] text-muted-foreground">
                Cada linha gerou uma entrada no estoque, com o valor unitário da nota.
              </p>
            </CardHeader>
            <CardContent className="p-0">
              {items.length === 0 ? (
                <div className="px-4 py-8">
                  <EmptyState
                    compact
                    title="Sem itens registrados"
                    description="Os itens desta nota não estão disponíveis no histórico."
                  />
                </div>
              ) : (
                <>
                  <div className="hidden md:block">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-y border-line bg-[#fafbf7]">
                          {["Produto", "Código", "Qtd.", "Unitário", "Total"].map((header) => (
                            <th
                              key={header}
                              className="px-4 py-2 text-left text-[9.5px] font-bold uppercase tracking-[0.06em] text-muted-foreground"
                            >
                              {header}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((item) => {
                          const product = data.products.find((candidate) => candidate.id === item.productId);
                          return (
                            <tr key={item.id} className="border-b border-line/70 last:border-0">
                              <td className="px-4 py-2.5">
                                <div className="flex items-center gap-2.5">
                                  <ProductThumb src={product?.imageUrl} name={item.description} size="xs" />
                                  <div className="min-w-0">
                                    {product ? (
                                      <Link
                                        href={`/produtos/${product.id}`}
                                        className="block max-w-[280px] truncate text-[12px] font-semibold text-ink hover:text-brand-700"
                                      >
                                        {item.description}
                                      </Link>
                                    ) : (
                                      <p className="max-w-[280px] truncate text-[12px] font-semibold text-ink">{item.description}</p>
                                    )}
                                    {item.ncm ? (
                                      <p className="font-mono text-[9px] text-muted-foreground">NCM {item.ncm}</p>
                                    ) : null}
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-2.5 font-mono text-[10.5px] text-muted-foreground">
                                {item.barcode ?? "—"}
                              </td>
                              <td className="num px-4 py-2.5 text-[11.5px] text-ink">
                                {formatNumber(item.quantity)} {item.unit.toLowerCase()}
                              </td>
                              <td className="num px-4 py-2.5 text-[11.5px] text-muted-foreground">
                                {formatCurrency(item.unitPrice)}
                              </td>
                              <td className="num px-4 py-2.5 text-[12px] font-semibold text-ink">
                                {formatCurrency(item.total || item.quantity * item.unitPrice)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                      <tfoot>
                        <tr className="bg-[#fbfcf8]">
                          <td colSpan={4} className="px-4 py-2.5 text-right text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                            Total dos itens
                          </td>
                          <td className="num px-4 py-2.5 text-[13px] font-extrabold text-ink">
                            {formatCurrency(items.reduce((sum, item) => sum + (item.total || item.quantity * item.unitPrice), 0))}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>

                  <div className="divide-y divide-line md:hidden">
                    {items.map((item) => {
                      const product = data.products.find((candidate) => candidate.id === item.productId);
                      return (
                        <div key={item.id} className="flex items-start gap-3 px-4 py-3">
                          <ProductThumb src={product?.imageUrl} name={item.description} size="sm" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[12px] font-semibold text-ink">{item.description}</p>
                            <p className="num text-[10px] text-muted-foreground">
                              {formatNumber(item.quantity)} {item.unit.toLowerCase()} × {formatCurrency(item.unitPrice)}
                            </p>
                          </div>
                          <p className="num shrink-0 text-[12px] font-bold text-ink">
                            {formatCurrency(item.total || item.quantity * item.unitPrice)}
                          </p>
                        </div>
                      );
                    })}
                    <div className="flex items-center justify-between bg-[#fbfcf8] px-4 py-2.5">
                      <span className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Total</span>
                      <span className="num text-[13px] font-extrabold text-ink">
                        {formatCurrency(items.reduce((sum, item) => sum + (item.total || item.quantity * item.unitPrice), 0))}
                      </span>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between pb-2">
              <CardTitle>Movimentações geradas</CardTitle>
              <Button asChild variant="ghost" size="sm" className="h-8">
                <Link href={`/movimentacoes?nota=${invoice.id}`}>
                  Ver histórico <ChevronLeft className="size-3.5 rotate-180" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent className="pt-0">
              {movements.length === 0 ? (
                <EmptyState
                  compact
                  title="Nenhuma movimentação vinculada"
                  description="As entradas desta nota aparecem aqui quando confirmadas."
                />
              ) : (
                <div className="divide-y divide-line/70">
                  {movements.map((movement) => (
                    <div key={movement.id} className="flex items-center gap-3 py-2.5">
                      <MovementBadge type={movement.type} />
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/produtos/${movement.productId}`}
                          className="block truncate text-[12px] font-semibold text-ink hover:text-brand-700"
                        >
                          {movement.productName}
                        </Link>
                        <p className="text-[9.5px] text-muted-foreground">
                          {formatDateTime(movement.createdAt)} · {movement.userName}
                          {movement.warehouseName ? ` · ${movement.warehouseName}` : ""}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="num text-[12px] font-bold text-[#1c7a45]">
                          +{formatNumber(movement.quantity)}
                        </p>
                        <p className="num text-[9.5px] text-muted-foreground">
                          saldo {formatNumber(movement.newStock)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Fornecedor</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 pt-0 text-[12px]">
              <div className="flex items-start gap-2.5">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
                  <Building2 className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="font-bold text-ink">{invoice.supplierName}</p>
                  <p className="font-mono text-[10px] text-muted-foreground">{invoice.supplierCnpj ?? "CNPJ não informado"}</p>
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-line pt-2 text-[11px]">
                <span className="inline-flex items-center gap-1.5 text-muted-foreground"><Hash className="size-3.5" /> Nota</span>
                <span className="font-mono font-semibold text-ink">{invoice.number}</span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="inline-flex items-center gap-1.5 text-muted-foreground"><CalendarDays className="size-3.5" /> Emissão</span>
                <span className="font-semibold text-ink">{formatDate(invoice.issueDate)}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Arquivo original</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              {attachments.length ? (
                <div className="space-y-2.5">
                  {attachments.map((url, index) => {
                    const image = /^data:image|\.(png|jpe?g|webp)(\?|$)/i.test(url);
                    const pdf = /^data:application\/pdf|\.pdf(\?|$)/i.test(url);
                    return (
                      <div key={`${url}-${index}`} className="space-y-2">
                        {image ? (
                          <a href={url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl border border-line">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={url} alt={`Página ${index + 1} da nota fiscal ${invoice.number}`} className="max-h-[360px] w-full object-contain" />
                          </a>
                        ) : (
                          <div className="flex items-center gap-2.5 rounded-xl border border-line bg-[#fbfcf8] p-3">
                            <span className="grid size-9 place-items-center rounded-lg bg-white text-brand-700">
                              <FileText className="size-4" />
                            </span>
                            <div className="min-w-0">
                              <p className="text-[11.5px] font-semibold text-ink">
                                {pdf ? "Nota em PDF" : "Arquivo da nota"} · página {index + 1}
                              </p>
                              <p className="text-[10px] text-muted-foreground">Abrir em nova aba</p>
                            </div>
                          </div>
                        )}
                        <Button asChild variant="outline" size="sm" className="w-full">
                          <a href={url} target="_blank" rel="noreferrer">
                            <FileText className="size-3.5" /> Abrir página {index + 1}
                          </a>
                        </Button>
                      </div>
                    );
                  })}
                  {attachments.length > 1 ? (
                    <p className="text-[10.5px] text-muted-foreground">
                      {attachments.length} páginas anexadas a esta nota.
                    </p>
                  ) : null}
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-[11.5px] leading-relaxed text-muted-foreground">
                    Esta nota foi registrada sem arquivo anexado. No modo produção, as fotos ficam em um
                    bucket privado com URL assinada.
                  </p>
                  <Button asChild variant="outline" size="sm" className="w-full">
                    <Link href="/notas/nova">Registrar nova nota</Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-[#d9e5cf] bg-[#f8fbf2]">
            <CardContent className="space-y-2 p-4">
              <p className="flex items-center gap-1.5 text-[12px] font-bold text-ink">
                <ShieldCheck className="size-3.5 text-brand-700" /> Arquivo privado
              </p>
              <p className="text-[10.5px] leading-relaxed text-[#5b6a54]">
                A imagem da nota é acessível apenas para membros da empresa. As URLs assinadas expiram
                automaticamente.
              </p>
            </CardContent>
          </Card>

          <Button asChild variant="ghost" className="w-full">
            <Link href={`/movimentacoes?produto=${items[0]?.productId ?? ""}`}>
              <ArrowLeftRight className="size-4" /> Movimentar produtos da nota
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
