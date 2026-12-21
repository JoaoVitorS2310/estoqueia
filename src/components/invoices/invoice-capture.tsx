"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Camera,
  CheckCircle2,
  FileText,
  ImagePlus,
  Info,
  Loader2,
  PackagePlus,
  Plus,
  ReceiptText,
  ScanLine,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/page-header";
import { ProductThumb } from "@/components/app/product-thumb";
import { ImageSearchDialog } from "@/components/app/image-search-dialog";
import { BarcodeScanner } from "@/components/app/barcode-scanner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useApp, useAppData } from "@/components/providers/app-provider";
import { compressImageFile, validateInvoiceFile } from "@/lib/files";
import { localProductImage } from "@/lib/product-images";
import { formatCurrency, formatNumber, normalizeText, toNumber } from "@/lib/utils";
import type {
  InvoiceExtraction,
  InvoiceReview,
  InvoiceReviewItem,
  Product,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type Stage = "capture" | "review" | "done";

type Header = {
  supplierName: string;
  supplierCnpj: string;
  number: string;
  issueDate: string;
  warehouseId: string;
};

function today() {
  return new Date().toISOString().slice(0, 10);
}

function emptyItem(): InvoiceReviewItem {
  return {
    description: "",
    barcode: null,
    ncm: null,
    quantity: 1,
    unit: "UN",
    unitPrice: 0,
    total: 0,
    productId: null,
    createNew: true,
    categoryId: null,
    minStock: 0,
    price: 0,
    cost: 0,
    expiryDate: null,
    imageUrl: null,
  };
}

function findProduct(products: Product[], barcode: string | null, description: string) {
  const digits = barcode ? barcode.replace(/\D+/g, "") : "";
  if (digits.length >= 8) {
    const byBarcode = products.find(
      (product) => product.barcode && product.barcode.replace(/\D+/g, "") === digits,
    );
    if (byBarcode) return byBarcode;
  }
  const name = normalizeText(description);
  return (
    products.find((product) => normalizeText(product.name) === name) ??
    products.find(
      (product) =>
        name.length > 6 &&
        (normalizeText(product.name).includes(name) || name.includes(normalizeText(product.name))),
    ) ??
    null
  );
}

function parsePasted(text: string): InvoiceReviewItem[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split(/[;\t]/).map((part) => part.trim());
      if (parts.length >= 3) {
        const quantity = Math.abs(toNumber(parts[1])) || 1;
        const unitPrice = Math.abs(toNumber(parts[2]));
        return {
          ...emptyItem(),
          description: parts[0],
          quantity,
          unitPrice,
          total: Number((quantity * unitPrice).toFixed(2)),
          cost: unitPrice,
        };
      }
      return { ...emptyItem(), description: line };
    });
}

export function InvoiceCapture() {
  const data = useAppData();
  const { client, refresh, mode } = useApp();
  const cameraRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [stage, setStage] = useState<Stage>("capture");
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [fileError, setFileError] = useState<string | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [imageSearchIndex, setImageSearchIndex] = useState<number | null>(null);
  const [photosLoading, setPhotosLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<{ invoiceId: string; created: number; updated: number } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [extractionSource, setExtractionSource] = useState<string | null>(null);
  const [chaveDialogOpen, setChaveDialogOpen] = useState(false);
  const [chaveValue, setChaveValue] = useState("");
  const [fetchingChave, setFetchingChave] = useState(false);
  const [chaveScannerOpen, setChaveScannerOpen] = useState(false);

  const defaultWarehouse = data.settings.defaultWarehouseId ?? data.warehouses[0]?.id ?? "";
  const [header, setHeader] = useState<Header>({
    supplierName: "",
    supplierCnpj: "",
    number: "",
    issueDate: today(),
    warehouseId: defaultWarehouse,
  });
  const [items, setItems] = useState<InvoiceReviewItem[]>([]);

  const file = files[0] ?? null;
  const previewUrl = previews[previewIndex] ?? previews[0] ?? null;
  const isPdf = (files[previewIndex] ?? file)?.type === "application/pdf";
  const MAX_PAGES = 8;

  useEffect(() => {
    const urls = files.map((item) => URL.createObjectURL(item));
    setPreviews(urls);
    setPreviewIndex(0);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [files]);

  const totals = useMemo(() => {
    const itemCount = items.length;
    const units = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
    const total = items.reduce(
      (sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0),
      0,
    );
    return { itemCount, units, total };
  }, [items]);

  const pickFiles = async (incoming: FileList | File[] | null | undefined) => {
    const list = Array.from(incoming ?? []);
    if (!list.length) return;
    const accepted: File[] = [];
    for (const incomingFile of list) {
      const error = validateInvoiceFile(incomingFile);
      if (error) {
        setFileError(error);
        break;
      }
      const duplicate = files.some(
        (item) => item.name === incomingFile.name && item.size === incomingFile.size && item.lastModified === incomingFile.lastModified,
      );
      if (duplicate) continue;
      try {
        accepted.push(
          incomingFile.type.startsWith("image/") && incomingFile.type !== "image/gif"
            ? await compressImageFile(incomingFile, { maxSize: 1900, quality: 0.86 })
            : incomingFile,
        );
      } catch {
        accepted.push(incomingFile);
      }
    }
    if (!accepted.length) return;
    setFileError(null);
    setAiNotice(null);
    setFiles((current) => [...current, ...accepted].slice(0, MAX_PAGES));
  };

  const removeFile = (index: number) => {
    setFiles((current) => current.filter((_, position) => position !== index));
    setFileError(null);
  };

  const itemFromExtraction = (raw: InvoiceExtraction["items"][number]): InvoiceReviewItem => {
    const match = findProduct(data.products, raw.barcode, raw.description);
    const unitPrice = Number(raw.unitPrice) || 0;
    const quantity = Number(raw.quantity) || 1;
    return {
      description: raw.description,
      barcode: raw.barcode,
      ncm: raw.ncm,
      quantity,
      unit: (raw.unit || "UN").toUpperCase().slice(0, 12),
      unitPrice,
      total: Number((quantity * unitPrice).toFixed(2)),
      productId: match?.id ?? null,
      createNew: !match,
      categoryId: match?.categoryId ?? null,
      minStock: match?.minStock ?? 0,
      price: match?.price ?? Number((unitPrice * 1.6).toFixed(2)),
      cost: unitPrice,
      expiryDate: raw.expiryDate ?? match?.expiryDate ?? null,
      imageUrl: match?.imageUrl ?? null,
    };
  };

  const autoFillPhotos = async (extracted: InvoiceReviewItem[]) => {
    const targets = extracted.filter((item) => !item.imageUrl).slice(0, 8);
    if (!targets.length) return;
    setPhotosLoading(true);
    await Promise.all(
      targets.map(async (target) => {
        let url = localProductImage(target.description);
        try {
          const response = await fetch(
            `/api/images/search?q=${encodeURIComponent(`${target.description} produto`)}`,
            { cache: "no-store" },
          );
          if (response.ok) {
            const json = (await response.json()) as {
              configured?: boolean;
              images?: Array<{ url: string }>;
            };
            if (json.configured && json.images?.length) url = json.images[0].url;
          }
        } catch {
          // mantém a ilustração local quando a busca não responde
        }
        setItems((current) =>
          current.map((item) =>
            !item.imageUrl && item.description === target.description
              ? { ...item, imageUrl: url }
              : item,
          ),
        );
      }),
    );
    setPhotosLoading(false);
  };

  const applyExtraction = (extraction: InvoiceExtraction, source: string) => {
    setHeader((current) => ({
      ...current,
      supplierName: extraction.supplier.name || "",
      supplierCnpj: extraction.supplier.cnpj || "",
      number: extraction.invoice.number || "",
      issueDate: extraction.invoice.issueDate || today(),
    }));
    const mapped = extraction.items.map(itemFromExtraction);
    setItems(mapped);
    void autoFillPhotos(mapped);
    setWarnings(extraction.warnings ?? []);
    setExtractionSource(source);
    setStage("review");
  };

  const runExtraction = async () => {
    if (!files.length) {
      setFileError("Envie a foto ou o PDF da nota antes de pedir a leitura.");
      return;
    }
    setExtracting(true);
    setAiNotice(null);
    try {
      const body = new FormData();
      files.forEach((item) => body.append("file", item));
      const response = await fetch("/api/ai/extract-invoice", { method: "POST", body });
      const json = (await response.json()) as {
        extraction?: InvoiceExtraction;
        error?: string;
      };
      if (!response.ok || !json.extraction) {
        setAiNotice(
          response.status === 503
            ? "A leitura automática por IA não está configurada neste ambiente. Você pode digitar ou colar os itens e usar a foto como comprovante — o fluxo de revisão e entrada funciona igual."
            : json.error ?? "Não foi possível ler a nota. Tente outra foto ou preencha manualmente.",
        );
        return;
      }
      applyExtraction(json.extraction, "Leitura por IA");
      toast.success("Nota lida. Revise os itens antes de confirmar.");
    } catch {
      setAiNotice("Não foi possível falar com o servidor de IA. Preencha manualmente ou tente de novo.");
    } finally {
      setExtracting(false);
    }
  };

  const fetchByChave = async (raw?: string) => {
    const chave = (raw ?? chaveValue).replace(/\D+/g, "");
    if (chave.length !== 44) {
      toast.error("A chave de acesso deve ter 44 dígitos.");
      return;
    }
    setFetchingChave(true);
    try {
      const response = await fetch("/api/nfe/fetch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chave }),
      });
      const json = (await response.json()) as { extraction?: InvoiceExtraction; error?: string };
      if (!response.ok || !json.extraction) {
        toast.error(json.error ?? "Não foi possível consultar a NF-e.");
        return;
      }
      applyExtraction(json.extraction, "XML da NF-e (SEFAZ)");
      setChaveDialogOpen(false);
      setChaveValue("");
      toast.success("NF-e encontrada. Revise os itens antes de confirmar.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Falha ao consultar a NF-e.");
    } finally {
      setFetchingChave(false);
    }
  };

  const startManual = (itemsToUse?: InvoiceReviewItem[], source?: string) => {
    const next = itemsToUse?.length ? itemsToUse : [emptyItem()];
    setItems(next);
    setWarnings([]);
    setExtractionSource(source ?? "Preenchimento manual");
    setStage("review");
    void autoFillPhotos(next);
  };

  const useDemoInvoice = () => {
    const examples: Array<{ description: string; barcode: string | null; quantity: number; unitPrice: number; unit: string }> = [
      { description: "Café Torrado e Moído 500g", barcode: "7896005801234", quantity: 12, unitPrice: 18.9, unit: "UN" },
      { description: "Álcool em Gel 500ml", barcode: "7893216549870", quantity: 24, unitPrice: 8.4, unit: "UN" },
      { description: "Papel Toalha Interfolhado", barcode: null, quantity: 5, unitPrice: 32.5, unit: "CX" },
      { description: "Filtro de Papel para Café 103", barcode: "7891112223334", quantity: 10, unitPrice: 6.2, unit: "PCT" },
    ];
    setHeader({
      supplierName: "Distribuidora Aurora Ltda",
      supplierCnpj: "12.345.678/0001-90",
      number: "009812",
      issueDate: today(),
      warehouseId: defaultWarehouse,
    });
    const mapped = examples.map((example) => {
      const match = findProduct(data.products, example.barcode, example.description);
      return {
        ...emptyItem(),
        description: example.description,
        barcode: example.barcode,
        quantity: example.quantity,
        unitPrice: example.unitPrice,
        total: Number((example.quantity * example.unitPrice).toFixed(2)),
        unit: example.unit,
        productId: match?.id ?? null,
        createNew: !match,
        categoryId: match?.categoryId ?? null,
        minStock: match?.minStock ?? 0,
        price: match?.price ?? Number((example.unitPrice * 1.6).toFixed(2)),
        cost: example.unitPrice,
        expiryDate: match?.expiryDate ?? null,
        imageUrl: match?.imageUrl ?? null,
      };
    });
    setItems(mapped);
    void autoFillPhotos(mapped);
    setWarnings(["Nota de exemplo com dados fictícios, criada para testar o fluxo no modo demonstração."]);
    setExtractionSource("Nota de exemplo (demonstração)");
    setStage("review");
  };

  const updateItem = (index: number, patch: Partial<InvoiceReviewItem>) => {
    setItems((current) =>
      current.map((item, position) => {
        if (position !== index) return item;
        const next = { ...item, ...patch };
        next.total = Number(((Number(next.quantity) || 0) * (Number(next.unitPrice) || 0)).toFixed(2));
        return next;
      }),
    );
  };

  const selectProduct = (index: number, value: string) => {
    if (value === "__new") {
      updateItem(index, { createNew: true, productId: null });
      return;
    }
    const product = data.products.find((item) => item.id === value);
    if (!product) return;
    updateItem(index, {
      createNew: false,
      productId: product.id,
      unit: product.unit.toUpperCase(),
      categoryId: product.categoryId,
      minStock: product.minStock,
      price: product.price,
      cost: product.cost,
      imageUrl: product.imageUrl,
      description: product.name,
    });
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (!header.supplierName.trim()) next.supplier = "Informe o fornecedor da nota.";
    if (!header.number.trim()) next.number = "Informe o número da nota.";
    if (!items.length) next.items = "Inclua pelo menos um item.";
    items.forEach((item, index) => {
      if (!item.description.trim()) next[`item-${index}-description`] = "Descreva o item.";
      if (!(Number(item.quantity) > 0)) next[`item-${index}-quantity`] = "Quantidade inválida.";
      if (!(Number(item.unitPrice) >= 0)) next[`item-${index}-price`] = "Valor unitário inválido.";
    });
    setErrors(next);
    if (Object.keys(next).length) {
      toast.error("Confira os campos destacados antes de confirmar.");
      return false;
    }
    return true;
  };

  const confirm = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const review: InvoiceReview = {
        supplierName: header.supplierName.trim(),
        supplierCnpj: header.supplierCnpj.trim() || null,
        number: header.number.trim(),
        issueDate: header.issueDate || null,
        total: Number(totals.total.toFixed(2)),
        warehouseId: header.warehouseId || null,
        file,
        files,
        items: items.map((item) => ({
          ...item,
          description: item.description.trim(),
          quantity: Number(item.quantity),
          unitPrice: Number(item.unitPrice),
          total: Number((Number(item.quantity) * Number(item.unitPrice)).toFixed(2)),
          price: item.createNew ? Number(item.price || Number(item.unitPrice) * 1.6) : item.price,
          minStock: item.createNew ? Number(item.minStock || 0) : item.minStock,
        })),
      };
      const response = await client.commitInvoice(review);
      await refresh();
      setResult(response);
      setStage("done");
      toast.success("Nota confirmada e estoque atualizado.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível confirmar a nota.");
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    setStage("capture");
    setFiles([]);
    setItems([]);
    setHeader({
      supplierName: "",
      supplierCnpj: "",
      number: "",
      issueDate: today(),
      warehouseId: defaultWarehouse,
    });
    setWarnings([]);
    setAiNotice(null);
    setErrors({});
    setResult(null);
    setExtractionSource(null);
    setPasteOpen(false);
    setPasteText("");
  };

  return (
    <div className="space-y-5">
      <PageHeader
        backHref={stage === "capture" ? "/notas" : undefined}
        eyebrow="Entrada por nota fiscal"
        title={stage === "capture" ? "Fotografar nota fiscal" : stage === "review" ? "Revisar nota" : "Nota confirmada"}
        description={
          stage === "capture"
            ? "Tire uma foto da nota ou envie o PDF. A IA lê fornecedor, itens e valores — e você confere tudo antes de mexer no estoque."
            : stage === "review"
              ? "Confira fornecedor, número e cada item. Produtos sem cadastro são criados já com a entrada."
              : "O estoque já foi atualizado e cada item tem histórico de movimentação."
        }
        actions={
          stage === "review" ? (
            <Button variant="ghost" onClick={() => setStage("capture")}>
              Trocar arquivo
            </Button>
          ) : stage === "done" ? (
            <Button variant="outline" onClick={reset}>
              <ReceiptText className="size-4" /> Nova nota
            </Button>
          ) : null
        }
      />

      {stage === "capture" ? (
        <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <Card>
            <CardHeader>
              <CardTitle>Foto ou PDF da nota</CardTitle>
              <p className="text-[11.5px] text-muted-foreground">
                Enquadre a nota inteira, com boa luz. DANFE, NFC-e e cupom fiscal funcionam.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              {files.length ? (
                <div className="space-y-3">
                  <div className="relative overflow-hidden rounded-2xl border border-line bg-[#f7f8f4]">
                    {isPdf && previewUrl ? (
                      <div className="flex aspect-[4/3] flex-col items-center justify-center gap-2 p-6 text-center">
                        <span className="grid size-12 place-items-center rounded-2xl bg-white text-brand-700 shadow-sm">
                          <FileText className="size-5" />
                        </span>
                        <p className="text-[13px] font-bold text-ink">{files[previewIndex].name}</p>
                        <p className="text-[11px] text-muted-foreground">PDF pronto para leitura</p>
                      </div>
                    ) : previewUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={previewUrl} alt={`Página ${previewIndex + 1} da nota fiscal`} className="max-h-[420px] w-full object-contain" />
                    ) : null}
                    <span className="absolute left-2 top-2 rounded-full bg-ink/70 px-2 py-1 text-[10px] font-bold text-white">
                      Página {previewIndex + 1} de {files.length}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {files.map((item, index) => (
                      <div key={`${item.name}-${index}`} className="relative">
                        <button
                          type="button"
                          onClick={() => setPreviewIndex(index)}
                          aria-label={`Ver página ${index + 1}`}
                          className={`flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl border-2 bg-white transition ${
                            index === previewIndex ? "border-brand-600" : "border-line hover:border-brand-200"
                          }`}
                        >
                          {previews[index] && item.type.startsWith("image/") ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={previews[index]} alt="" className="size-full object-cover" />
                          ) : (
                            <FileText className="size-5 text-brand-700" />
                          )}
                          <span className="absolute bottom-0 right-0 rounded-tl-lg bg-ink px-1.5 py-0.5 text-[9px] font-bold text-white">
                            {index + 1}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFile(index)}
                          className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-ink text-white shadow-sm"
                          aria-label={`Remover página ${index + 1}`}
                        >
                          <X className="size-3" />
                        </button>
                      </div>
                    ))}
                    {files.length < MAX_PAGES ? (
                      <>
                        <Button variant="outline" size="sm" onClick={() => cameraRef.current?.click()}>
                          <Camera className="size-3.5" /> Tirar outra foto
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => fileRef.current?.click()}>
                          <Upload className="size-3.5" /> Adicionar página
                        </Button>
                      </>
                    ) : null}
                  </div>

                  <p className="text-[10.5px] leading-relaxed text-muted-foreground">
                    {files.length} de {MAX_PAGES} páginas adicionadas. A IA lê todas juntas e consolida os
                    itens sem duplicar. Notas longas podem virar várias fotos.
                  </p>

                  <div className="grid gap-2 sm:grid-cols-2">
                    <Button onClick={() => void runExtraction()} loading={extracting} disabled={extracting}>
                      {!extracting ? <Sparkles className="size-4" /> : null}
                      Ler nota com IA
                    </Button>
                    <Button variant="outline" onClick={() => startManual()} disabled={extracting}>
                      Continuar sem IA
                    </Button>
                  </div>
                  {aiNotice ? (
                    <div className="flex items-start gap-2.5 rounded-xl border border-[#f0dfb9] bg-[#fdf7e8] px-3.5 py-3 text-[11.5px] leading-relaxed text-[#8a5a12]">
                      <Info className="mt-0.5 size-4 shrink-0" />
                      <div className="space-y-1.5">
                        <p>{aiNotice}</p>
                        <div className="flex flex-wrap gap-2">
                          <Button size="sm" variant="outline" className="h-7 bg-white text-[10.5px]" onClick={() => startManual()}>
                            Preencher manualmente
                          </Button>
                          <Button size="sm" variant="ghost" className="h-7 text-[10.5px]" onClick={() => setPasteOpen(true)}>
                            Colar itens
                          </Button>
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-line bg-[#fbfcf8] px-4 py-10 text-center">
                    <span className="grid size-14 place-items-center rounded-2xl bg-white text-brand-600 shadow-sm">
                      <Camera className="size-6" />
                    </span>
                    <div>
                      <p className="text-[14px] font-bold text-ink">Comece pela câmera</p>
                      <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
                        Tire uma foto por página. Se a nota for longa, adicione quantas páginas precisar
                        (até {MAX_PAGES}).
                      </p>
                    </div>
                    <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
                      <Button onClick={() => cameraRef.current?.click()}>
                        <Camera className="size-4" /> Tirar foto
                      </Button>
                      <Button variant="outline" onClick={() => fileRef.current?.click()}>
                        <Upload className="size-4" /> Escolher arquivo
                      </Button>
                    </div>
                    <p className="text-[10px] text-muted-foreground">JPG, PNG, WebP ou PDF · até 4 MB por página</p>
                  </div>
                </div>
              )}

              <input
                ref={cameraRef}
                type="file"
                accept="image/*"
                capture="environment"
                aria-label="Fotografar uma página da nota fiscal"
                className="sr-only"
                onChange={(event) => {
                  void pickFiles(event.target.files);
                  event.target.value = "";
                }}
              />
              <input
                ref={fileRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf"
                aria-label="Adicionar páginas da nota fiscal (imagens ou PDF)"
                className="sr-only"
                onChange={(event) => {
                  void pickFiles(event.target.files);
                  event.target.value = "";
                }}
              />
              {fileError ? (
                <p className="rounded-xl border border-[#f1cec5] bg-[#fdf0ec] px-3 py-2 text-[11.5px] text-[#8f3823]">
                  {fileError}
                </p>
              ) : null}
              <div className="rounded-xl border border-line bg-[#fbfcf8] p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[12px] font-bold text-ink">Sem foto no celular agora?</p>
                    <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted-foreground">
                      Digite os itens ou cole a lista copiada do sistema do fornecedor.
                    </p>
                  </div>
                  <Button size="sm" variant="outline" className="shrink-0" onClick={() => startManual()}>
                    Digitar itens
                  </Button>
                </div>
              </div>

              {mode === "demo" ? (
                <div className="rounded-xl border border-[#d9e5cf] bg-[#f5faec] p-3.5">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="flex items-center gap-1.5 text-[12px] font-bold text-ink">
                        <Sparkles className="size-3.5 text-brand-700" /> Testar o fluxo completo
                      </p>
                      <p className="mt-0.5 text-[10.5px] leading-relaxed text-[#5b6a54]">
                        Preenche uma nota fictícia com 3 produtos existentes e 1 novo.
                      </p>
                    </div>
                    <Button size="sm" variant="ink" className="shrink-0" onClick={useDemoInvoice}>
                      Usar nota de exemplo
                    </Button>
                  </div>
                </div>
              ) : null}

              {pasteOpen ? (
                <div className="space-y-2 rounded-xl border border-line bg-white p-3.5">
                  <Label htmlFor="paste-items">Cole um item por linha</Label>
                  <p className="text-[10.5px] text-muted-foreground">
                    Formato: <code className="font-mono">descrição;quantidade;valor unitário</code> — ou só a
                    descrição para completar depois.
                  </p>
                  <Textarea
                    id="paste-items"
                    value={pasteText}
                    onChange={(event) => setPasteText(event.target.value)}
                    placeholder={"Café Torrado 500g;12;18,90\nÁlcool em Gel 500ml;24;8,40"}
                    className="min-h-[120px] font-mono text-[11.5px]"
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      onClick={() => {
                        const parsed = parsePasted(pasteText);
                        if (!parsed.length) {
                          toast.error("Cole pelo menos uma linha.");
                          return;
                        }
                        startManual(parsed, "Itens colados");
                        setPasteOpen(false);
                      }}
                    >
                      Usar {parsePasted(pasteText).length || 0} itens
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setPasteOpen(false)}>
                      Cancelar
                    </Button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setPasteOpen(true)}
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-brand-700 hover:underline"
                >
                  <PackagePlus className="size-3.5" /> Colar itens da nota
                </button>
              )}
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card className="border-brand-100 bg-brand-50/30">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <ScanLine className="size-4 text-brand-700" /> Chave de acesso da NF-e
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 pt-0">
                <p className="text-[11.5px] leading-relaxed text-muted-foreground">
                  Escaneie o código de barras da DANFE (44 dígitos) ou digite a chave. O sistema consulta a SEFAZ usando o certificado digital instalado nesta máquina e importa o XML da nota.
                </p>
                <Button variant="outline" className="w-full" onClick={() => setChaveDialogOpen(true)}>
                  <ScanLine className="size-4" /> Buscar NF-e pela chave
                </Button>
                <p className="text-[10px] leading-relaxed text-muted-foreground">
                  Requer certificado digital (A1/A3) instalado no Windows e permissão de acesso à NF-e.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Como funciona</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 pt-0">
                {[
                  { step: "01", title: "Foto ou PDF", text: "A imagem vai para o servidor e nunca expõe a chave da IA." },
                  { step: "02", title: "Leitura estruturada", text: "Fornecedor, CNPJ, número e itens voltam em JSON." },
                  { step: "03", title: "Revisão humana", text: "Você corrige, escolhe produtos e confirma a entrada." },
                ].map((item) => (
                  <div key={item.step} className="flex items-start gap-2.5">
                    <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-[#f1f4ed] font-mono text-[9px] font-bold text-brand-700">
                      {item.step}
                    </span>
                    <div>
                      <p className="text-[12px] font-bold text-ink">{item.title}</p>
                      <p className="text-[10.5px] leading-relaxed text-muted-foreground">{item.text}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">O que a IA lê</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5 pt-0">
                {[
                  "Razão social e CNPJ do emitente",
                  "Número e data de emissão",
                  "Descrição, código de barras e NCM",
                  "Quantidade, unidade e valor unitário",
                  "Total da nota e avisos de divergência",
                ].map((item) => (
                  <p key={item} className="flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
                    <BadgeCheck className="mt-0.5 size-3.5 shrink-0 text-brand-600" />
                    {item}
                  </p>
                ))}
                <div className="mt-2 rounded-lg bg-[#f7f8f4] px-2.5 py-2 text-[10px] leading-relaxed text-muted-foreground">
                  Nenhum item entra no estoque sem você confirmar. A IA sugere; a decisão é sua.
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      ) : null}

      {stage === "review" ? (
        <div className="space-y-4">
          <Card>
            <CardHeader className="flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <CardTitle>Dados da nota</CardTitle>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {extractionSource ?? "Revisão"} · edite o que precisar
                </p>
              </div>
              {files.length ? (
                <div className="flex items-center gap-2 rounded-xl border border-line bg-[#fbfcf8] p-1.5 pr-3">
                  <div className="flex -space-x-2">
                    {files.map((item, index) => (
                      <span key={`${item.name}-${index}`} className="grid size-9 place-items-center overflow-hidden rounded-lg border-2 border-white bg-white text-brand-700 shadow-sm">
                        {previews[index] && item.type.startsWith("image/") ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={previews[index]} alt="" className="size-full object-cover" />
                        ) : (
                          <FileText className="size-3.5" />
                        )}
                      </span>
                    ))}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10.5px] font-semibold text-ink">
                      {files.length} {files.length === 1 ? "página anexada" : "páginas anexadas"}
                    </p>
                    <p className="text-[9px] text-muted-foreground">clique em “Trocar arquivo” para editar</p>
                  </div>
                </div>
              ) : null}
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-1.5 lg:col-span-1">
                <Label htmlFor="supplier">Fornecedor</Label>
                <Input
                  id="supplier"
                  value={header.supplierName}
                  onChange={(event) => setHeader((current) => ({ ...current, supplierName: event.target.value }))}
                  placeholder="Distribuidora Aurora Ltda"
                  aria-invalid={!!errors.supplier}
                />
                {errors.supplier ? <p className="text-[11px] font-medium text-destructive">{errors.supplier}</p> : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cnpj" optional>CNPJ do fornecedor</Label>
                <Input
                  id="cnpj"
                  value={header.supplierCnpj}
                  onChange={(event) => setHeader((current) => ({ ...current, supplierCnpj: event.target.value }))}
                  placeholder="00.000.000/0000-00"
                  inputMode="numeric"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="number">Número da nota</Label>
                <Input
                  id="number"
                  value={header.number}
                  onChange={(event) => setHeader((current) => ({ ...current, number: event.target.value }))}
                  placeholder="009812"
                  aria-invalid={!!errors.number}
                />
                {errors.number ? <p className="text-[11px] font-medium text-destructive">{errors.number}</p> : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="issueDate" optional>Data de emissão</Label>
                <Input
                  id="issueDate"
                  type="date"
                  value={header.issueDate}
                  onChange={(event) => setHeader((current) => ({ ...current, issueDate: event.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="warehouse">Depósito de destino</Label>
                <Select
                  id="warehouse"
                  value={header.warehouseId}
                  onChange={(event) => setHeader((current) => ({ ...current, warehouseId: event.target.value }))}
                >
                  {data.warehouses.map((warehouse) => (
                    <option key={warehouse.id} value={warehouse.id}>
                      {warehouse.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Total da nota</Label>
                <div className="flex h-10 items-center justify-between rounded-xl border border-line bg-[#fbfcf8] px-3">
                  <span className="num text-[15px] font-extrabold text-ink">{formatCurrency(totals.total)}</span>
                  <span className="text-[10px] text-muted-foreground">
                    {totals.itemCount} {totals.itemCount === 1 ? "item" : "itens"} · {formatNumber(totals.units)} un
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {warnings.length ? (
            <div className="rounded-xl border border-[#f0dfb9] bg-[#fdf7e8] px-3.5 py-3">
              <p className="flex items-center gap-1.5 text-[12px] font-bold text-[#8a5a12]">
                <AlertTriangle className="size-3.5" /> Avisos da leitura
              </p>
              <ul className="mt-1 space-y-0.5">
                {warnings.map((warning) => (
                  <li key={warning} className="text-[11px] leading-relaxed text-[#8a5a12]">
                    • {warning}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-extrabold tracking-tight text-ink">Itens da nota</h2>
                <p className="text-[11px] text-muted-foreground">
                  Escolha o produto de cada linha. Sem correspondência, o produto é criado e a foto é
                  buscada automaticamente — confira antes de confirmar.
                </p>
              </div>
              {photosLoading ? (
                <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold text-brand-700">
                  <Loader2 className="size-3.5 animate-spin" /> Buscando fotos…
                </span>
              ) : null}
              <Button variant="outline" size="sm" onClick={() => setItems((current) => [...current, emptyItem()])}>
                <Plus className="size-3.5" /> Adicionar item
              </Button>
            </div>

            {errors.items ? (
              <p className="rounded-xl border border-[#f1cec5] bg-[#fdf0ec] px-3 py-2 text-[11.5px] text-[#8f3823]">
                {errors.items}
              </p>
            ) : null}

            <div className="space-y-2.5">
              {items.map((item, index) => {
                const matched = item.productId ? data.products.find((product) => product.id === item.productId) : null;
                const category = data.categories.find((c) => c.id === (item.categoryId ?? matched?.categoryId));
                return (
                  <Card key={index} className={cn("p-3.5 sm:p-4", errors[`item-${index}-description`] && "border-[#e9bdb2]")}>
                    <div className="flex items-start gap-3">
                      <span className="mt-2 hidden font-mono text-[10px] font-bold text-muted-foreground sm:block">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      {matched || item.imageUrl ? (
                        <ProductThumb
                          src={item.imageUrl ?? matched?.imageUrl ?? null}
                          name={item.description}
                          categoryColor={category?.color}
                          size="md"
                        />
                      ) : (
                        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#fdf7e8] text-[#9a620f]">
                          <PackagePlus className="size-4" />
                        </span>
                      )}
                      <div className="min-w-0 flex-1 space-y-2.5">
                        <div className="flex items-start gap-2">
                          <div className="min-w-0 flex-1">
                            <Input
                              value={item.description}
                              onChange={(event) => updateItem(index, { description: event.target.value })}
                              placeholder="Descrição do item na nota"
                              aria-label={`Descrição do item ${index + 1}`}
                              aria-invalid={!!errors[`item-${index}-description`]}
                              className="h-9 text-[12.5px] font-semibold"
                            />
                            {errors[`item-${index}-description`] ? (
                              <p className="mt-0.5 text-[10.5px] font-medium text-destructive">
                                {errors[`item-${index}-description`]}
                              </p>
                            ) : null}
                          </div>
                          <button
                            type="button"
                            onClick={() => setItems((current) => current.filter((_, position) => position !== index))}
                            className="grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground transition hover:bg-[#fdf0ec] hover:text-destructive"
                            aria-label={`Remover item ${index + 1}`}
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>

                        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[1.5fr_repeat(4,minmax(0,0.6fr))]">
                          <div className="space-y-1">
                            <Label className="text-[10px]" htmlFor={`product-${index}`}>Produto no catálogo</Label>
                            <Select
                              id={`product-${index}`}
                              value={item.createNew ? "__new" : item.productId ?? "__new"}
                              onChange={(event) => selectProduct(index, event.target.value)}
                              className={cn("h-9 text-[11.5px]", item.createNew && "border-[#e6d3a8] bg-[#fffdf6]")}
                            >
                              <option value="__new">➕ Criar novo produto</option>
                              {data.products.map((product) => (
                                <option key={product.id} value={product.id}>
                                  {product.name}
                                </option>
                              ))}
                            </Select>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[10px]" htmlFor={`qty-${index}`}>Qtd.</Label>
                            <Input
                              id={`qty-${index}`}
                              type="number"
                              min="0.01"
                              step="any"
                              inputMode="decimal"
                              value={item.quantity}
                              onChange={(event) => updateItem(index, { quantity: Number(event.target.value) })}
                              className="h-9 text-[12px]"
                              aria-invalid={!!errors[`item-${index}-quantity`]}
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[10px]" htmlFor={`unit-${index}`}>Unidade</Label>
                            <Input
                              id={`unit-${index}`}
                              value={item.unit}
                              onChange={(event) => updateItem(index, { unit: event.target.value.toUpperCase().slice(0, 12) })}
                              className="h-9 text-[12px] uppercase"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[10px]" htmlFor={`price-${index}`}>Valor unit.</Label>
                            <Input
                              id={`price-${index}`}
                              type="number"
                              min="0"
                              step="0.01"
                              inputMode="decimal"
                              value={item.unitPrice}
                              onChange={(event) => updateItem(index, { unitPrice: Number(event.target.value) })}
                              className="h-9 text-[12px]"
                              aria-invalid={!!errors[`item-${index}-price`]}
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[10px]" htmlFor={`expiry-${index}`}>Validade</Label>
                            <Input
                              id={`expiry-${index}`}
                              type="date"
                              value={item.expiryDate ?? ""}
                              onChange={(event) => updateItem(index, { expiryDate: event.target.value || null })}
                              className="h-9 text-[12px]"
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-[10.5px]">
                          <Badge variant={item.createNew ? "warning" : "success"}>
                            {item.createNew ? "Produto novo" : "Entrada em produto existente"}
                          </Badge>
                          <span className="num font-semibold text-ink">{formatCurrency(item.total)}</span>
                          {matched ? (
                            <span className="text-muted-foreground">
                              saldo atual {formatNumber(matched.stock)} {matched.unit} →{" "}
                              {formatNumber(matched.stock + Number(item.quantity))} {matched.unit}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">entra com {formatNumber(item.quantity)} un</span>
                          )}
                          {item.barcode ? (
                            <span className="font-mono text-[9.5px] text-muted-foreground">{item.barcode}</span>
                          ) : null}
                          {item.createNew && item.imageUrl ? (
                            <span className="text-[10px] font-semibold text-brand-700">Foto sugerida — confira</span>
                          ) : null}
                        </div>

                        {item.createNew ? (
                          <div className="grid gap-2 rounded-xl bg-[#fbfcf8] p-2.5 sm:grid-cols-[1fr_1fr_1fr_auto]">
                            <div className="space-y-1">
                              <Label className="text-[10px]" htmlFor={`category-${index}`}>Categoria</Label>
                              <Select
                                id={`category-${index}`}
                                value={item.categoryId ?? ""}
                                onChange={(event) => updateItem(index, { categoryId: event.target.value || null })}
                                className="h-8 text-[11px]"
                              >
                                <option value="">Sem categoria</option>
                                {data.categories.map((option) => (
                                  <option key={option.id} value={option.id}>{option.name}</option>
                                ))}
                              </Select>
                            </div>
                            <div className="space-y-1">
                              <Label className="text-[10px]" htmlFor={`sell-${index}`}>Preço de venda</Label>
                              <Input
                                id={`sell-${index}`}
                                type="number"
                                min="0"
                                step="0.01"
                                value={item.price ?? 0}
                                onChange={(event) => updateItem(index, { price: Number(event.target.value) })}
                                className="h-8 text-[11px]"
                              />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-[10px]" htmlFor={`min-${index}`}>Estoque mínimo</Label>
                              <Input
                                id={`min-${index}`}
                                type="number"
                                min="0"
                                step="1"
                                value={item.minStock ?? 0}
                                onChange={(event) => updateItem(index, { minStock: Number(event.target.value) })}
                                className="h-8 text-[11px]"
                              />
                            </div>
                            <div className="flex items-end">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-8 w-full gap-1 text-[10px] sm:w-auto"
                                onClick={() => setImageSearchIndex(index)}
                              >
                                <ImagePlus className="size-3" /> Foto
                              </Button>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>

            <Button variant="outline" className="w-full" onClick={() => setItems((current) => [...current, emptyItem()])}>
              <Plus className="size-4" /> Adicionar outro item
            </Button>
          </div>

          <Card>
            <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
                  Resumo da entrada
                </p>
                <p className="num mt-0.5 text-xl font-extrabold text-ink">{formatCurrency(totals.total)}</p>
                <p className="text-[11px] text-muted-foreground">
                  {totals.itemCount} {totals.itemCount === 1 ? "item" : "itens"} · {formatNumber(totals.units)} unidades ·{" "}
                  {items.filter((item) => item.createNew).length} produto(s) novo(s)
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button variant="outline" onClick={() => setStage("capture")} disabled={saving}>
                  Voltar
                </Button>
                <Button onClick={() => void confirm()} loading={saving} size="lg">
                  <CheckCircle2 className="size-4" /> Confirmar entrada no estoque
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {stage === "done" && result ? (
        <div className="space-y-4">
          <Card className="overflow-hidden">
            <div className="relative overflow-hidden bg-brand-700 px-5 py-8 text-white sm:px-8">
              <div className="pointer-events-none absolute inset-0 hero-grid opacity-30" />
              <div className="relative flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-lime text-ink">
                    <CheckCircle2 className="size-6" />
                  </span>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-lime">Estoque atualizado</p>
                    <h2 className="mt-1 text-2xl font-extrabold tracking-[-0.03em]">
                      Nota {header.number} confirmada
                    </h2>
                    <p className="mt-1 text-[12px] leading-relaxed text-white/65">
                      {formatNumber(result.created)} produto(s) criado(s) · {formatNumber(result.updated)}{" "}
                      atualizado(s) · {formatCurrency(totals.total)} em itens
                    </p>
                  </div>
                </div>
                <Button asChild variant="lime">
                  <Link href={`/notas/${result.invoiceId}`}>Ver nota <ArrowRight className="size-4" /></Link>
                </Button>
              </div>
            </div>
            <CardContent className="grid gap-3 p-4 sm:grid-cols-3">
              {[
                { label: "Produtos criados", value: result.created },
                { label: "Produtos atualizados", value: result.updated },
                { label: "Itens na nota", value: items.length },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-line bg-[#fbfcf8] p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">{item.label}</p>
                  <p className="num mt-1 text-xl font-extrabold text-ink">{formatNumber(item.value)}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { href: `/notas/${result.invoiceId}`, icon: ReceiptText, title: "Detalhe da nota", text: "Itens, valores e arquivo original." },
              { href: "/movimentacoes", icon: ScanLine, title: "Movimentações", text: "Cada item gerou uma entrada no histórico." },
              { href: "/produtos", icon: Wand2, title: "Produtos", text: "Revise preços e fotos dos novos itens." },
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
              <Camera className="size-4" /> Fotografar outra nota
            </Button>
            <Button asChild variant="ghost">
              <Link href="/dashboard">Voltar ao dashboard</Link>
            </Button>
          </div>
        </div>
      ) : null}

      {(extracting || fetchingChave) ? (
        <div className="fixed inset-0 z-40 grid place-items-center bg-ink/30 backdrop-blur-[2px]">
          <div className="flex items-center gap-3 rounded-2xl bg-white px-5 py-4 shadow-pop">
            <Loader2 className="size-5 animate-spin text-brand-600" />
            <div>
              <p className="text-[13px] font-bold text-ink">{fetchingChave ? "Consultando a SEFAZ..." : "Lendo a nota fiscal..."}</p>
              <p className="text-[11px] text-muted-foreground">
                {fetchingChave ? "Buscando o XML da NF-e com o certificado desta máquina." : "Isso costuma levar alguns segundos."}
              </p>
            </div>
          </div>
        </div>
      ) : null}

      <Dialog open={chaveDialogOpen} onOpenChange={setChaveDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ScanLine className="size-5 text-brand-600" /> Buscar NF-e pela chave de acesso
            </DialogTitle>
            <DialogDescription>
              Escaneie o código de barras da DANFE ou digite a chave (44 dígitos). O sistema consulta a SEFAZ com o certificado digital desta máquina.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="chave-nfe">Chave de acesso (44 dígitos)</Label>
              <div className="flex gap-2">
                <Input
                  id="chave-nfe"
                  value={chaveValue}
                  onChange={(e) => setChaveValue(e.target.value.replace(/\D+/g, "").slice(0, 44))}
                  placeholder="0000 0000 0000 0000 0000 0000 0000 0000 0000 0000 0000"
                  inputMode="numeric"
                  className="font-mono text-[12px]"
                />
                <Button type="button" variant="outline" onClick={() => setChaveScannerOpen(true)} aria-label="Escanear código de barras da chave">
                  <Camera className="size-4" />
                </Button>
              </div>
              <p className="text-[10px] text-muted-foreground">
                Dica: você também pode escanear o QR Code da NFC-e se ele contiver a chave.
              </p>
            </div>
            <div className="rounded-xl border border-line bg-[#fbfcf8] px-3 py-2.5 text-[10.5px] leading-relaxed text-muted-foreground">
              <p className="font-semibold text-ink">Como funciona</p>
              <p className="mt-0.5">A consulta usa o certificado digital instalado no Windows (A1/A3). Se o certificado exigir PIN, o Windows pode solicitar.</p>
            </div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setChaveDialogOpen(false)}>Cancelar</Button>
            <Button onClick={() => void fetchByChave()} loading={fetchingChave} disabled={fetchingChave || chaveValue.replace(/\D+/g, "").length !== 44}>
              <ScanLine className="size-4" /> Consultar SEFAZ
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <BarcodeScanner
        open={chaveScannerOpen}
        onOpenChange={setChaveScannerOpen}
        title="Escanear chave de acesso da NF-e"
        onDetect={(code) => {
          const digits = code.replace(/\D+/g, "");
          const match44 = code.match(/(\d{44})/);
          const chave = match44 ? match44[1] : digits.slice(0, 44);
          setChaveValue(chave);
          setChaveScannerOpen(false);
          if (chave.length === 44) {
            toast.success("Chave lida. Consultando SEFAZ...");
            void fetchByChave(chave);
          } else {
            toast.message("Código lido. Confira a chave e clique em Consultar SEFAZ.");
          }
        }}
      />

      <ImageSearchDialog
        open={imageSearchIndex !== null}
        onOpenChange={(open) => {
          if (!open) setImageSearchIndex(null);
        }}
        initialQuery={imageSearchIndex !== null ? items[imageSearchIndex]?.description ?? "" : ""}
        onSelect={(url) => {
          if (imageSearchIndex !== null) {
            updateItem(imageSearchIndex, { imageUrl: url });
            if (url) toast.success("Foto vinculada ao novo produto.");
          }
        }}
      />
    </div>
  );
}
