"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Camera,
  Check,
  ImagePlus,
  Loader2,
  Plus,
  ScanBarcode,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/page-header";
import { BarcodeScanner } from "@/components/app/barcode-scanner";
import { ImageSearchDialog } from "@/components/app/image-search-dialog";
import { ProductThumb } from "@/components/app/product-thumb";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useApp, useAppData } from "@/components/providers/app-provider";
import { PRODUCT_UNITS, productMargin, parseUnit } from "@/lib/constants";
import { compressImageFile, readFileAsDataUrl, validateImageFile } from "@/lib/files";
import { formatCurrency, normalizeText, slugify } from "@/lib/utils";
import { productSchema } from "@/lib/validations";
import type { Product, ProductUnit } from "@/lib/types";

type FormValues = {
  name: string;
  description: string;
  sku: string;
  barcode: string;
  categoryId: string;
  unit: ProductUnit;
  cost: number;
  price: number;
  minStock: number;
  stock: number;
  expiryDate: string;
};

type GalleryItem = { url?: string; file?: File; preview: string };

type AiSuggestion = {
  name: string;
  category: string;
  description: string;
};

export function ProductForm({ product }: { product?: Product }) {
  const data = useAppData();
  const { client, refresh } = useApp();
  const router = useRouter();
  const primaryInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(product?.imageUrl ?? null);
  const [primaryFile, setPrimaryFile] = useState<File | null>(null);
  const [gallery, setGallery] = useState<GalleryItem[]>(
    (product?.gallery ?? [])
      .filter((url) => url !== product?.imageUrl)
      .map((url) => ({ url, preview: url })),
  );
  const [scannerOpen, setScannerOpen] = useState(false);
  const [imageSearchOpen, setImageSearchOpen] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [categorySaving, setCategorySaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [suggestion, setSuggestion] = useState<AiSuggestion | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(productSchema) as Resolver<FormValues>,
    defaultValues: {
      name: product?.name ?? "",
      description: product?.description ?? "",
      sku: product?.sku ?? "",
      barcode: product?.barcode ?? "",
      categoryId: product?.categoryId ?? "",
      unit: product?.unit ?? "un",
      cost: product?.cost ?? 0,
      price: product?.price ?? 0,
      minStock: product?.minStock ?? 0,
      stock: product?.stock ?? 0,
      expiryDate: product?.expiryDate ?? "",
    },
  });

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    watch,
    formState: { errors },
  } = form;

  const cost = Number(watch("cost") || 0);
  const price = Number(watch("price") || 0);
  const name = watch("name");
  const margin = productMargin({ cost, price });
  const markupValue = useMemo(() => Math.max(price - cost, 0) * 1, [price, cost]);

  const pickPrimary = async (file: File) => {
    const error = validateImageFile(file);
    if (error) {
      toast.error(error);
      return;
    }
    try {
      const compressed = await compressImageFile(file, { maxSize: 1400, quality: 0.84 });
      const preview = await readFileAsDataUrl(compressed);
      setPrimaryFile(compressed);
      setImageUrl(preview);
      setSuggestion(null);
    } catch {
      toast.error("Não foi possível processar a imagem.");
    }
  };

  const pickGallery = async (files: FileList | null) => {
    if (!files?.length) return;
    const next: GalleryItem[] = [];
    for (const file of Array.from(files).slice(0, 4)) {
      const error = validateImageFile(file);
      if (error) {
        toast.error(error);
        continue;
      }
      try {
        const compressed = await compressImageFile(file, { maxSize: 1200, quality: 0.8 });
        next.push({ file: compressed, preview: await readFileAsDataUrl(compressed) });
      } catch {
        toast.error(`Não foi possível processar ${file.name}.`);
      }
    }
    setGallery((current) => [...current, ...next].slice(0, 5));
  };

  const suggestWithAi = async () => {
    if (!primaryFile) {
      toast.error("Envie ou tire uma foto do produto primeiro.");
      return;
    }
    setAiLoading(true);
    setSuggestion(null);
    try {
      const body = new FormData();
      body.append("image", primaryFile);
      const response = await fetch("/api/ai/product-suggest", { method: "POST", body });
      const json = (await response.json()) as {
        suggestion?: AiSuggestion;
        error?: string;
      };
      if (!response.ok || !json.suggestion) {
        throw new Error(json.error ?? "A IA não conseguiu sugerir os dados.");
      }
      setSuggestion(json.suggestion);
      toast.success("Sugestão pronta. Revise antes de aplicar.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível usar a IA agora.");
    } finally {
      setAiLoading(false);
    }
  };

  const applySuggestion = async () => {
    if (!suggestion) return;
    setValue("name", suggestion.name, { shouldValidate: true });
    setValue("description", suggestion.description, { shouldValidate: true });
    if (suggestion.category) {
      const existing = data.categories.find(
        (category) => normalizeText(category.name) === normalizeText(suggestion.category),
      );
      if (existing) {
        setValue("categoryId", existing.id);
      } else {
        try {
          const created = await client.createCategory(suggestion.category);
          await refresh();
          setValue("categoryId", created.id);
        } catch {
          // categoria é opcional; não bloqueia o preenchimento
        }
      }
    }
    toast.success("Sugestões aplicadas. Confira os campos.");
  };

  const createCategory = async () => {
    if (newCategory.trim().length < 2) {
      toast.error("Informe o nome da categoria.");
      return;
    }
    setCategorySaving(true);
    try {
      const category = await client.createCategory(newCategory.trim());
      await refresh();
      setValue("categoryId", category.id);
      setNewCategory("");
      setCategoryOpen(false);
      toast.success("Categoria criada.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível criar a categoria.");
    } finally {
      setCategorySaving(false);
    }
  };

  const onSubmit = async (values: FormValues) => {
    setSaving(true);
    setUploadingPhoto(true);
    try {
      const externalImage = imageUrl && !imageUrl.startsWith("data:") ? imageUrl : null;
      const galleryUrls = gallery.filter((item) => item.url).map((item) => item.url as string);
      const input = {
        name: values.name,
        description: values.description ?? "",
        sku: values.sku,
        barcode: values.barcode || null,
        categoryId: values.categoryId || null,
        unit: parseUnit(values.unit),
        cost: Number(values.cost),
        price: Number(values.price),
        minStock: Number(values.minStock),
        expiryDate: values.expiryDate || null,
        imageUrl: externalImage,
        gallery: galleryUrls,
        ...(product ? {} : { stock: Number(values.stock) }),
      };

      let targetId = product?.id;
      if (product) {
        await client.updateProduct(product.id, input);
      } else {
        const created = await client.createProduct(input);
        targetId = created.id;
      }
      if (!targetId) throw new Error("Não foi possível salvar o produto.");

      let finalImage = externalImage;
      const uploadedGallery: string[] = [];

      if (primaryFile) {
        setUploadingPhoto(true);
        finalImage = await client.uploadProductImage(primaryFile, targetId);
      }
      for (const item of gallery) {
        if (item.file) {
          const url = await client.uploadProductGalleryImage(item.file, targetId);
          uploadedGallery.push(url);
        }
      }

      const finalGallery = Array.from(
        new Set(
          [
            ...(finalImage ? [finalImage] : []),
            ...galleryUrls,
            ...uploadedGallery,
          ].filter(Boolean),
        ),
      );

      if (primaryFile || uploadedGallery.length || finalGallery.length !== galleryUrls.length) {
        await client.updateProduct(targetId, {
          ...input,
          imageUrl: finalImage,
          gallery: finalGallery,
        });
      }

      await refresh();
      toast.success(product ? "Produto atualizado." : "Produto criado com sucesso.");
      router.push(`/produtos/${targetId}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível salvar o produto.");
    } finally {
      setSaving(false);
      setUploadingPhoto(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        backHref={product ? `/produtos/${product.id}` : "/produtos"}
        eyebrow={product ? "Editar produto" : "Novo produto"}
        title={product ? product.name : "Cadastrar produto"}
        description={
          product
            ? "Altere os dados do catálogo. O saldo muda apenas por movimentações."
            : "Preencha os dados ou envie uma foto para a IA sugerir nome, categoria e descrição."
        }
        actions={
          <Button type="submit" form="product-form" loading={saving}>
            <Check className="size-4" /> {product ? "Salvar alterações" : "Criar produto"}
          </Button>
        }
      />

      <form id="product-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Informações do produto</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="name">Nome do produto</Label>
                  <Input
                    id="name"
                    placeholder="Ex.: Café Torrado e Moído 500g"
                    aria-invalid={!!errors.name}
                    {...register("name")}
                  />
                  {errors.name ? <p className="text-[11px] font-medium text-destructive">{errors.name.message}</p> : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="description" optional>Descrição</Label>
                  <Textarea
                    id="description"
                    placeholder="Marca, embalagem, observações de reposição…"
                    className="min-h-[88px]"
                    {...register("description")}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="sku">SKU / código interno</Label>
                    <div className="flex gap-2">
                      <Input
                        id="sku"
                        placeholder="CAF-500"
                        className="font-mono uppercase"
                        aria-invalid={!!errors.sku}
                        {...register("sku")}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label="Gerar SKU pelo nome"
                        title="Gerar SKU pelo nome"
                        onClick={() => {
                          const base = slugify(getValues("name")).toUpperCase().slice(0, 18);
                          if (base) setValue("sku", base, { shouldValidate: true });
                        }}
                      >
                        <Wand2 className="size-4" />
                      </Button>
                    </div>
                    {errors.sku ? <p className="text-[11px] font-medium text-destructive">{errors.sku.message}</p> : null}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="barcode" optional>Código de barras</Label>
                    <div className="flex gap-2">
                      <Input
                        id="barcode"
                        placeholder="7896005801234"
                        inputMode="numeric"
                        className="font-mono"
                        {...register("barcode")}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label="Escanear código de barras"
                        onClick={() => setScannerOpen(true)}
                      >
                        <ScanBarcode className="size-4" />
                      </Button>
                    </div>
                    {errors.barcode ? <p className="text-[11px] font-medium text-destructive">{errors.barcode.message}</p> : null}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="categoryId">Categoria</Label>
                      <button
                        type="button"
                        onClick={() => setCategoryOpen(true)}
                        className="inline-flex items-center gap-0.5 text-[10px] font-bold text-brand-700 hover:underline"
                      >
                        <Plus className="size-3" /> Nova
                      </button>
                    </div>
                    <Select id="categoryId" {...register("categoryId")}>
                      <option value="">Sem categoria</option>
                      {data.categories.map((category) => (
                        <option key={category.id} value={category.id}>{category.name}</option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="unit">Unidade</Label>
                    <Select id="unit" {...register("unit")}>
                      {PRODUCT_UNITS.map((unit) => (
                        <option key={unit.value} value={unit.value}>{unit.label} ({unit.short})</option>
                      ))}
                    </Select>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="cost">Custo</Label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-muted-foreground">R$</span>
                      <Input id="cost" type="number" step="0.01" min="0" inputMode="decimal" className="pl-9" aria-invalid={!!errors.cost} {...register("cost", { valueAsNumber: true })} />
                    </div>
                    {errors.cost ? <p className="text-[11px] font-medium text-destructive">{errors.cost.message}</p> : null}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="price">Preço de venda</Label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-muted-foreground">R$</span>
                      <Input id="price" type="number" step="0.01" min="0" inputMode="decimal" className="pl-9" aria-invalid={!!errors.price} {...register("price", { valueAsNumber: true })} />
                    </div>
                    {errors.price ? <p className="text-[11px] font-medium text-destructive">{errors.price.message}</p> : null}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="minStock">Estoque mínimo</Label>
                    <Input id="minStock" type="number" step="1" min="0" inputMode="numeric" aria-invalid={!!errors.minStock} {...register("minStock", { valueAsNumber: true })} />
                    {errors.minStock ? <p className="text-[11px] font-medium text-destructive">{errors.minStock.message}</p> : null}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  {!product ? (
                    <div className="space-y-1.5">
                      <Label htmlFor="stock">Saldo inicial</Label>
                      <Input id="stock" type="number" step="any" min="0" inputMode="decimal" {...register("stock", { valueAsNumber: true })} />
                      <p className="text-[10px] text-muted-foreground">
                        Gera uma movimentação de entrada “Saldo inicial do cadastro”.
                      </p>
                      {errors.stock ? <p className="text-[11px] font-medium text-destructive">{errors.stock.message}</p> : null}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-line bg-[#fbfcf8] px-3.5 py-3">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Saldo atual</p>
                      <p className="num mt-1 text-lg font-extrabold text-ink">
                        {product.stock} <span className="text-xs font-medium text-muted-foreground">{product.unit}</span>
                      </p>
                      <p className="mt-0.5 text-[10px] text-muted-foreground">Altere em Movimentações.</p>
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <Label htmlFor="expiryDate" optional>Validade</Label>
                    <Input id="expiryDate" type="date" {...register("expiryDate")} />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Galeria de fotos</CardTitle>
                <p className="text-[11px] text-muted-foreground">Até 5 imagens auxiliares, além da principal.</p>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {gallery.map((item, index) => (
                    <div key={`${item.preview}-${index}`} className="group relative aspect-square overflow-hidden rounded-xl border border-line bg-[#f7f8f4]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.preview} alt="" className="size-full object-cover" />
                      <div className="absolute inset-x-1 bottom-1 flex gap-1 opacity-0 transition group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={() => {
                            const previous = imageUrl;
                            setImageUrl(item.preview);
                            setPrimaryFile(item.file ?? null);
                            setGallery((current) => [
                              ...current.filter((_, i) => i !== index),
                              ...(previous && previous.startsWith("http")
                                ? [{ url: previous, preview: previous }]
                                : previous && !previous.startsWith("data:")
                                  ? [{ url: previous, preview: previous }]
                                  : []),
                            ]);
                          }}
                          className="flex-1 rounded bg-white/95 py-1 text-[8px] font-bold text-ink"
                        >
                          Principal
                        </button>
                        <button
                          type="button"
                          onClick={() => setGallery((current) => current.filter((_, i) => i !== index))}
                          className="grid size-6 place-items-center rounded bg-white/95 text-destructive"
                          aria-label="Remover foto da galeria"
                        >
                          <X className="size-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {gallery.length < 5 ? (
                    <button
                      type="button"
                      onClick={() => galleryInputRef.current?.click()}
                      className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-line bg-[#fbfcf8] text-muted-foreground transition hover:border-brand-300 hover:text-brand-700"
                    >
                      <Plus className="size-4" />
                      <span className="text-[9px] font-semibold">Adicionar</span>
                    </button>
                  ) : null}
                </div>
                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  aria-label="Adicionar fotos à galeria do produto"
                  className="sr-only"
                  onChange={(event) => {
                    void pickGallery(event.target.files);
                    event.target.value = "";
                  }}
                />
                <p className="mt-2 text-[10px] text-muted-foreground">
                  As imagens são comprimidas antes do upload. No modo demonstração, ficam no navegador.
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle>Foto principal</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="relative mx-auto aspect-square w-full max-w-[240px] overflow-hidden rounded-2xl border border-line bg-[#f7f8f4]">
                  {imageUrl ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={imageUrl} alt="Foto principal do produto" className="size-full object-cover" />
                      <button
                        type="button"
                        onClick={() => {
                          setImageUrl(null);
                          setPrimaryFile(null);
                        }}
                        className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-ink/70 text-white backdrop-blur"
                        aria-label="Remover foto principal"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </>
                  ) : (
                    <div className="flex size-full flex-col items-center justify-center gap-2 p-6 text-center">
                      <span className="grid size-12 place-items-center rounded-2xl bg-white text-brand-600 shadow-sm">
                        <ImagePlus className="size-5" />
                      </span>
                      <p className="text-[12px] font-semibold text-ink">Sem foto ainda</p>
                      <p className="text-[10px] leading-relaxed text-muted-foreground">
                        Tire uma foto do produto ou escolha uma na internet.
                      </p>
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => primaryInputRef.current?.click()}>
                    <Camera className="size-3.5" /> Câmera
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => setImageSearchOpen(true)}>
                    <Sparkles className="size-3.5" /> Internet
                  </Button>
                </div>
                <input
                  ref={primaryInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  capture="environment"
                  aria-label="Tirar foto ou escolher imagem principal do produto"
                  className="sr-only"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void pickPrimary(file);
                    event.target.value = "";
                  }}
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="w-full"
                  loading={aiLoading}
                  disabled={!primaryFile}
                  onClick={() => void suggestWithAi()}
                >
                  {!aiLoading ? <Sparkles className="size-3.5" /> : null}
                  Sugerir nome e categoria com IA
                </Button>
                {!primaryFile ? (
                  <p className="text-center text-[9.5px] text-muted-foreground">
                    Envie uma nova foto para habilitar a sugestão por IA.
                  </p>
                ) : null}

                {suggestion ? (
                  <div className="rounded-xl border border-[#d5e6c5] bg-[#f4faeb] p-3">
                    <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-brand-800">
                      <Sparkles className="size-3" /> Sugestão da IA
                    </p>
                    <p className="mt-1.5 text-[11px] font-semibold text-ink">{suggestion.name}</p>
                    <p className="text-[10px] text-muted-foreground">{suggestion.category}</p>
                    <p className="mt-1 line-clamp-2 text-[10px] leading-relaxed text-muted-foreground">{suggestion.description}</p>
                    <div className="mt-2 flex gap-2">
                      <Button type="button" size="sm" className="h-7 flex-1 text-[10px]" onClick={() => void applySuggestion()}>
                        Aplicar
                      </Button>
                      <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-[10px]" onClick={() => setSuggestion(null)}>
                        Descartar
                      </Button>
                    </div>
                  </div>
                ) : null}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-3 p-5">
                <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Resumo</p>
                <div className="flex items-baseline justify-between">
                  <span className="text-[12px] text-muted-foreground">Margem</span>
                  <span className={`num text-lg font-extrabold ${margin >= 30 ? "text-[#1c7a45]" : margin >= 15 ? "text-[#9a620f]" : "text-[#a63f27]"}`}>
                    {margin.toFixed(0)}%
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-[12px] text-muted-foreground">Lucro bruto / un.</span>
                  <span className="num text-[13px] font-semibold text-ink">{formatCurrency(markupValue)}</span>
                </div>
                <div className="h-px bg-line" />
                <p className="text-[10px] leading-relaxed text-muted-foreground">
                  O valor do estoque usa o custo. O preço de venda aparece no catálogo e nos
                  relatórios.
                </p>
              </CardContent>
            </Card>

            <div className="flex flex-col gap-2">
              <Button type="submit" size="lg" loading={saving || uploadingPhoto}>
                <Check className="size-4" /> {product ? "Salvar alterações" : "Criar produto"}
              </Button>
              <Button type="button" variant="ghost" onClick={() => router.back()}>
                Cancelar
              </Button>
            </div>
          </div>
        </div>
      </form>

      <BarcodeScanner
        open={scannerOpen}
        onOpenChange={setScannerOpen}
        onDetect={(code) => {
          setValue("barcode", code, { shouldValidate: true });
          toast.success("Código de barras lido.");
        }}
      />

      <ImageSearchDialog
        open={imageSearchOpen}
        onOpenChange={setImageSearchOpen}
        initialQuery={name || getValues("sku") || ""}
        onSelect={(url) => {
          if (url) {
            setImageUrl(url);
            setPrimaryFile(null);
            toast.success("Foto selecionada.");
          } else {
            setImageUrl(null);
            setPrimaryFile(null);
          }
        }}
      />

      <Dialog open={categoryOpen} onOpenChange={setCategoryOpen}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>Nova categoria</DialogTitle>
            <DialogDescription>Crie uma categoria para organizar o catálogo.</DialogDescription>
          </DialogHeader>
          <DialogBody>
            <Label htmlFor="new-category">Nome</Label>
            <Input
              id="new-category"
              autoFocus
              value={newCategory}
              onChange={(event) => setNewCategory(event.target.value)}
              placeholder="Ex.: Bebidas"
              className="mt-1.5"
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void createCategory();
                }
              }}
            />
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCategoryOpen(false)}>Cancelar</Button>
            <Button loading={categorySaving} onClick={() => void createCategory()}>Criar categoria</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
