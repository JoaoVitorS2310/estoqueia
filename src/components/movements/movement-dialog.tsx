"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Check,
  RotateCcw,
  ScanBarcode,
  Search,
  SlidersHorizontal,
  TriangleAlert,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { BarcodeScanner } from "@/components/app/barcode-scanner";
import { ProductThumb } from "@/components/app/product-thumb";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useApp, useAppData } from "@/components/providers/app-provider";
import { MOVEMENT_TYPES } from "@/lib/constants";
import { movementSchema } from "@/lib/validations";
import { formatCurrency, formatNumber, normalizeText } from "@/lib/utils";
import type { MovementType } from "@/lib/types";
import { cn } from "@/lib/utils";

type FormValues = {
  productId: string;
  type: MovementType;
  quantity: number;
  reason: string;
  warehouseId: string;
  unitCost?: number | null;
};

const TYPE_ICON: Record<MovementType, React.ComponentType<{ className?: string }>> = {
  entrada: ArrowDownToLine,
  saida: ArrowUpFromLine,
  ajuste: SlidersHorizontal,
  perda: TriangleAlert,
  devolucao: RotateCcw,
};

export function MovementDialog({
  open,
  onOpenChange,
  initialProductId,
  initialType = "entrada",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialProductId?: string | null;
  initialType?: MovementType;
}) {
  const data = useAppData();
  const { client, refresh } = useApp();
  const [selectedId, setSelectedId] = useState<string | null>(initialProductId ?? null);
  const [productQuery, setProductQuery] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [scannerOpen, setScannerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const openerRef = useRef<HTMLElement | null>(null);

  const defaultWarehouse = data.settings.defaultWarehouseId ?? data.warehouses[0]?.id ?? "";

  const form = useForm<FormValues>({
    resolver: zodResolver(movementSchema) as Resolver<FormValues>,
    defaultValues: {
      productId: initialProductId ?? "",
      type: initialType,
      quantity: 1,
      reason: "",
      warehouseId: defaultWarehouse,
      unitCost: null,
    },
  });

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = form;

  useEffect(() => {
    if (!open) return;
    const product = data.products.find((item) => item.id === initialProductId);
    reset({
      productId: initialProductId ?? "",
      type: initialType,
      quantity: initialType === "ajuste" ? product?.stock ?? 0 : 1,
      reason: "",
      warehouseId: defaultWarehouse,
      unitCost: null,
    });
    setSelectedId(initialProductId ?? null);
    setProductQuery("");
    setCustomerId("");
  }, [open, initialProductId, initialType, reset, defaultWarehouse, data.products]);

  const selected = data.products.find((product) => product.id === selectedId);
  const type = watch("type");
  const quantity = Number(watch("quantity") || 0);
  const category = data.categories.find((item) => item.id === selected?.categoryId);

  const results = useMemo(() => {
    const term = normalizeText(productQuery);
    if (!term) return data.products.slice(0, 6);
    return data.products
      .filter(
        (product) =>
          normalizeText(product.name).includes(term) ||
          normalizeText(product.sku).includes(term) ||
          (product.barcode ?? "").includes(productQuery.trim()),
      )
      .slice(0, 8);
  }, [data.products, productQuery]);

  const chooseProduct = (productId: string) => {
    setSelectedId(productId);
    setValue("productId", productId, { shouldValidate: true });
    const product = data.products.find((item) => item.id === productId);
    if (watch("type") === "ajuste") {
      setValue("quantity", product?.stock ?? 0);
    }
  };

  const onSubmit = async (values: FormValues) => {
    if (!selected) {
      toast.error("Selecione o produto que será movimentado.");
      return;
    }
    if (values.type === "ajuste" && Number(values.quantity) === selected.stock) {
      toast.error("O saldo informado é igual ao saldo atual.");
      return;
    }
    if (
      (values.type === "saida" || values.type === "perda") &&
      Number(values.quantity) > selected.stock
    ) {
      toast.error(`Estoque insuficiente: disponível ${formatNumber(selected.stock)} ${selected.unit}.`);
      return;
    }

    setSaving(true);
    try {
      await client.createMovement({
        productId: values.productId,
        type: values.type,
        quantity: Number(values.quantity),
        reason: values.reason?.trim() || undefined,
        warehouseId: values.warehouseId || null,
        unitCost: values.unitCost ? Number(values.unitCost) : null,
        customerId: values.type === "saida" ? customerId || null : null,
      });
      await refresh();
      const newStock =
        values.type === "ajuste"
          ? Number(values.quantity)
          : values.type === "entrada" || values.type === "devolucao"
            ? selected.stock + Number(values.quantity)
            : selected.stock - Number(values.quantity);
      toast.success("Movimentação registrada.");
      if (newStock <= selected.minStock) {
        toast.warning(
          `“${selected.name}” está em ${formatNumber(newStock)} ${selected.unit}, no ou abaixo do mínimo.`,
        );
      }
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível registrar a movimentação.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          size="lg"
          onOpenAutoFocus={() => {
            openerRef.current = document.activeElement as HTMLElement | null;
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            openerRef.current?.focus();
          }}
        >
          <DialogHeader>
            <DialogTitle>Nova movimentação</DialogTitle>
            <DialogDescription>
              O saldo é atualizado na hora e fica registrado com responsável, motivo e documento.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)}>
            <DialogBody className="space-y-5">
              <div>
                <Label>Tipo de movimentação</Label>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {MOVEMENT_TYPES.map((option) => {
                    const Icon = TYPE_ICON[option.value];
                    const active = type === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => {
                          setValue("type", option.value);
                          if (option.value === "ajuste" && selected) {
                            setValue("quantity", selected.stock);
                          }
                        }}
                        className={cn(
                          "flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-center transition",
                          active
                            ? "border-brand-500 bg-brand-50 text-brand-800 ring-2 ring-brand-500/15"
                            : "border-line bg-white text-muted-foreground hover:border-brand-200 hover:text-ink",
                        )}
                        aria-pressed={active}
                      >
                        <Icon className="size-4" />
                        <span className="text-[10.5px] font-bold">{option.label}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1.5 text-[10px] text-muted-foreground">
                  {MOVEMENT_TYPES.find((option) => option.value === type)?.description}
                </p>
              </div>

              {type === "saida" ? (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="movement-customer" optional>Cliente desta venda</Label>
                    <Link href="/clientes?novo=1" className="text-[10px] font-semibold text-brand-700 hover:underline">Cadastrar cliente</Link>
                  </div>
                  <Select id="movement-customer" value={customerId} onChange={(event) => setCustomerId(event.target.value)}>
                    <option value="">Sem cliente vinculado</option>
                    {data.customers.map((customer) => (
                      <option key={customer.id} value={customer.id}>{customer.name}</option>
                    ))}
                  </Select>
                  <p className="text-[10px] text-muted-foreground">Ao vincular, a compra entra no histórico do cliente.</p>
                </div>
              ) : null}

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Produto</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 gap-1 px-2 text-[10px]"
                    onClick={() => setScannerOpen(true)}
                  >
                    <ScanBarcode className="size-3.5" /> Escanear
                  </Button>
                </div>

                {selected ? (
                  <div className="flex items-center gap-3 rounded-xl border border-brand-200 bg-brand-50/50 p-3">
                    <ProductThumb
                      src={selected.imageUrl}
                      name={selected.name}
                      categoryColor={category?.color}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-bold text-ink">{selected.name}</p>
                      <p className="num text-[10.5px] text-muted-foreground">
                        {selected.sku} · saldo {formatNumber(selected.stock)} {selected.unit} · mín.{" "}
                        {formatNumber(selected.minStock)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(null);
                        setValue("productId", "", { shouldValidate: true });
                      }}
                      className="grid size-7 place-items-center rounded-lg text-muted-foreground hover:bg-white hover:text-ink"
                      aria-label="Trocar produto"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="rounded-xl border border-line">
                    <div className="relative border-b border-line">
                      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                      <input
                        value={productQuery}
                        onChange={(event) => setProductQuery(event.target.value)}
                        placeholder="Buscar por nome, SKU ou código…"
                        className="h-10 w-full rounded-t-xl bg-transparent pl-9 pr-3 text-[12.5px] outline-none placeholder:text-muted-foreground/80"
                        aria-label="Buscar produto para movimentar"
                      />
                    </div>
                    <div className="max-h-52 overflow-y-auto scroll-thin p-1">
                      {results.length === 0 ? (
                        <p className="px-3 py-4 text-center text-[11px] text-muted-foreground">
                          Nenhum produto encontrado.
                        </p>
                      ) : (
                        results.map((product) => {
                          const productCategory = data.categories.find((item) => item.id === product.categoryId);
                          return (
                            <button
                              key={product.id}
                              type="button"
                              onClick={() => chooseProduct(product.id)}
                              className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition hover:bg-[#f3f6ef]"
                            >
                              <ProductThumb
                                src={product.imageUrl}
                                name={product.name}
                                categoryColor={productCategory?.color}
                                size="xs"
                              />
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[12px] font-semibold text-ink">{product.name}</span>
                                <span className="block font-mono text-[8.5px] uppercase text-muted-foreground">{product.sku}</span>
                              </span>
                              <span className="num text-[10px] font-semibold text-muted-foreground">
                                {formatNumber(product.stock)} {product.unit}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
                {errors.productId ? (
                  <p className="text-[11px] font-medium text-destructive">{errors.productId.message}</p>
                ) : null}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="quantity">
                    {type === "ajuste" ? "Saldo contado" : "Quantidade"}
                  </Label>
                  <div className="relative">
                    <Input
                      id="quantity"
                      type="number"
                      step="any"
                      min="0"
                      inputMode="decimal"
                      aria-invalid={!!errors.quantity}
                      {...register("quantity", { valueAsNumber: true })}
                    />
                    {selected ? (
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-muted-foreground">
                        {selected.unit}
                      </span>
                    ) : null}
                  </div>
                  {errors.quantity ? (
                    <p className="text-[11px] font-medium text-destructive">{errors.quantity.message}</p>
                  ) : null}
                  {type === "ajuste" && selected ? (
                    <p className="text-[10px] text-muted-foreground">
                      Saldo atual: {formatNumber(selected.stock)} {selected.unit}. A diferença vira um ajuste.
                    </p>
                  ) : null}
                  {type === "saida" && selected && quantity > selected.stock ? (
                    <p className="text-[10px] font-medium text-destructive">
                      Acima do saldo disponível ({formatNumber(selected.stock)}).
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="warehouseId">Depósito</Label>
                  <Select id="warehouseId" {...register("warehouseId")}>
                    {data.warehouses.map((warehouse) => (
                      <option key={warehouse.id} value={warehouse.id}>
                        {warehouse.name}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              {type === "entrada" ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="unitCost" optional>Custo unitário</Label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-muted-foreground">R$</span>
                      <Input
                        id="unitCost"
                        type="number"
                        step="0.01"
                        min="0"
                        inputMode="decimal"
                        className="pl-9"
                        placeholder={selected ? formatCurrency(selected.cost) : "0,00"}
                        {...register("unitCost", { valueAsNumber: true })}
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label optional>Documento de origem</Label>
                    <div className="flex h-10 items-center rounded-xl border border-line bg-[#fbfcf8] px-3 text-[11px] text-muted-foreground">
                      Nota fiscal? Use “Nova nota por foto”.
                    </div>
                    <p className="text-[9.5px] text-muted-foreground">
                      A entrada por foto guarda o arquivo, o fornecedor e os itens da nota.
                    </p>
                  </div>
                </div>
              ) : null}

              <div className="space-y-1.5">
                <Label htmlFor="reason">
                  Motivo {["perda", "devolucao"].includes(type) ? "" : "(opcional)"}
                </Label>
                <Textarea
                  id="reason"
                  placeholder={
                    type === "entrada"
                      ? "Ex.: Compra do fornecedor Aurora, pedido 458"
                      : type === "saida"
                        ? "Ex.: Venda no balcão, pedido 1024"
                        : type === "perda"
                          ? "Ex.: Embalagem rasgada no transporte"
                          : type === "devolucao"
                            ? "Ex.: Devolução do cliente, pedido 998"
                            : "Ex.: Inventário mensal"
                  }
                  className="min-h-[72px]"
                  aria-invalid={!!errors.reason}
                  {...register("reason")}
                />
                {errors.reason ? (
                  <p className="text-[11px] font-medium text-destructive">{errors.reason.message}</p>
                ) : null}
              </div>
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
              <Button type="submit" loading={saving}>
                <Check className="size-4" /> Registrar movimentação
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <BarcodeScanner
        open={scannerOpen}
        onOpenChange={setScannerOpen}
        onDetect={(code) => {
          const digits = code.replace(/\D+/g, "");
          const product = data.products.find(
            (item) =>
              (item.barcode && item.barcode.replace(/\D+/g, "") === digits) ||
              normalizeText(item.sku) === normalizeText(code),
          );
          if (product) {
            chooseProduct(product.id);
            toast.success(`Produto encontrado: ${product.name}`);
          } else {
            setProductQuery(code);
            toast.error("Nenhum produto com este código. Busque pelo nome ou cadastre o produto.");
          }
        }}
      />

      {selected ? (
        <div className="sr-only" aria-live="polite">
          Produto selecionado: {selected.name}. Saldo atual {selected.stock} {selected.unit}.
        </div>
      ) : null}

      <Badge className="hidden">{type}</Badge>
    </>
  );
}
