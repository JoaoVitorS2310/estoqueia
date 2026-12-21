"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  BellRing,
  Building2,
  Check,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  Loader2,
  LockKeyhole,
  LogOut,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Tags,
  Trash2,
  Warehouse,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/app/empty-state";
import { RoleBadge } from "@/components/app/status-badges";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useApp, useAppData } from "@/components/providers/app-provider";
import { formatCurrency, formatDate, formatDateTime, formatNumber } from "@/lib/utils";
import { CATEGORY_COLORS } from "@/lib/constants";
import { downloadBlob } from "@/lib/files";
import { downloadCsv, downloadPdfReport, reportFilename } from "@/lib/export";
import { signOut } from "@/lib/auth";
import { resetDemoDb } from "@/lib/demo/db";
import type { Category, Warehouse as WarehouseType } from "@/lib/types";

export function SettingsView({ initialTab }: { initialTab?: string }) {
  const data = useAppData();
  const { client, refresh, mode } = useApp();
  const router = useRouter();
  const isAdmin = data.user.role === "admin";

  const [alerts, setAlerts] = useState({
    lowStockEmail: data.settings.lowStockEmail,
    lowStockWhatsapp: data.settings.lowStockWhatsapp,
    whatsappNumber: data.settings.whatsappNumber,
    alertEmail: data.settings.alertEmail || data.user.email,
  });
  const [savingAlerts, setSavingAlerts] = useState(false);
  const [alertError, setAlertError] = useState<string | null>(null);

  const [warehouseDialog, setWarehouseDialog] = useState<{ open: boolean; editing: WarehouseType | null }>({
    open: false,
    editing: null,
  });
  const [warehouseName, setWarehouseName] = useState("");
  const [warehouseCity, setWarehouseCity] = useState("");
  const [savingWarehouse, setSavingWarehouse] = useState(false);
  const [deletingWarehouse, setDeletingWarehouse] = useState<WarehouseType | null>(null);

  const [newCategory, setNewCategory] = useState("");
  const [savingCategory, setSavingCategory] = useState(false);

  const [exporting, setExporting] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  useEffect(() => {
    setAlerts({
      lowStockEmail: data.settings.lowStockEmail,
      lowStockWhatsapp: data.settings.lowStockWhatsapp,
      whatsappNumber: data.settings.whatsappNumber,
      alertEmail: data.settings.alertEmail || data.user.email,
    });
  }, [data.settings, data.user.email]);

  const saveAlerts = async () => {
    setAlertError(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(alerts.alertEmail.trim())) {
      setAlertError("Informe um e-mail válido para receber os alertas.");
      return;
    }
    if (alerts.lowStockWhatsapp && alerts.whatsappNumber.replace(/\D+/g, "").length < 10) {
      setAlertError("Informe o WhatsApp com DDD para ativar os alertas por mensagem.");
      return;
    }
    setSavingAlerts(true);
    try {
      await client.updateSettings({
        lowStockEmail: alerts.lowStockEmail,
        lowStockWhatsapp: alerts.lowStockWhatsapp,
        whatsappNumber: alerts.whatsappNumber.replace(/[^\d+()\-\s]/g, "").trim(),
        alertEmail: alerts.alertEmail.trim(),
      });
      await refresh();
      toast.success("Preferências de alerta salvas.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível salvar as preferências.");
    } finally {
      setSavingAlerts(false);
    }
  };

  const openWarehouse = (warehouse: WarehouseType | null) => {
    setWarehouseName(warehouse?.name ?? "");
    setWarehouseCity(warehouse?.city ?? "");
    setWarehouseDialog({ open: true, editing: warehouse });
  };

  const saveWarehouse = async () => {
    if (warehouseName.trim().length < 2) {
      toast.error("Informe o nome do depósito.");
      return;
    }
    setSavingWarehouse(true);
    try {
      if (warehouseDialog.editing) {
        await client.updateWarehouse(warehouseDialog.editing.id, {
          name: warehouseName.trim(),
          city: warehouseCity.trim() || null,
        });
        toast.success("Depósito atualizado.");
      } else {
        await client.createWarehouse({
          name: warehouseName.trim(),
          city: warehouseCity.trim() || null,
        });
        toast.success("Depósito criado.");
      }
      await refresh();
      setWarehouseDialog({ open: false, editing: null });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível salvar o depósito.");
    } finally {
      setSavingWarehouse(false);
    }
  };

  const removeWarehouse = async () => {
    if (!deletingWarehouse) return;
    setSavingWarehouse(true);
    try {
      await client.deleteWarehouse(deletingWarehouse.id);
      await refresh();
      toast.success("Depósito removido.");
      setDeletingWarehouse(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível remover o depósito.");
    } finally {
      setSavingWarehouse(false);
    }
  };

  const createCategory = async () => {
    if (newCategory.trim().length < 2) {
      toast.error("Informe o nome da categoria.");
      return;
    }
    setSavingCategory(true);
    try {
      await client.createCategory(newCategory.trim());
      await refresh();
      setNewCategory("");
      toast.success("Categoria criada.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível criar a categoria.");
    } finally {
      setSavingCategory(false);
    }
  };

  const exportProductsCsv = () => {
    downloadCsv(
      reportFilename("produtos"),
      [
        { header: "Nome", value: (product: (typeof data.products)[number]) => product.name },
        { header: "SKU", value: (product) => product.sku },
        { header: "Código de barras", value: (product) => product.barcode ?? "" },
        {
          header: "Categoria",
          value: (product) => data.categories.find((category) => category.id === product.categoryId)?.name ?? "",
        },
        { header: "Unidade", value: (product) => product.unit },
        { header: "Saldo", value: (product) => product.stock },
        { header: "Estoque mínimo", value: (product) => product.minStock },
        { header: "Custo", value: (product) => product.cost.toFixed(2).replace(".", ",") },
        { header: "Preço", value: (product) => product.price.toFixed(2).replace(".", ",") },
        { header: "Validade", value: (product) => product.expiryDate ?? "" },
        { header: "Atualizado em", value: (product) => formatDate(product.updatedAt) },
      ],
      data.products,
    );
    toast.success("Catálogo exportado em CSV.");
  };

  const exportMovementsCsv = () => {
    downloadCsv(
      reportFilename("movimentacoes"),
      [
        { header: "Data", value: (movement: (typeof data.movements)[number]) => formatDateTime(movement.createdAt) },
        { header: "Produto", value: (movement) => movement.productName },
        { header: "Tipo", value: (movement) => movement.type },
        { header: "Quantidade", value: (movement) => movement.quantity },
        { header: "Saldo anterior", value: (movement) => movement.previousStock },
        { header: "Saldo novo", value: (movement) => movement.newStock },
        { header: "Motivo", value: (movement) => movement.reason ?? "" },
        { header: "Responsável", value: (movement) => movement.userName },
      ],
      data.movements,
    );
    toast.success("Movimentações exportadas em CSV.");
  };

  const exportInventoryPdf = async () => {
    setExporting("pdf");
    try {
      await downloadPdfReport({
        title: "Inventário de estoque",
        subtitle: `${data.products.length} produtos · ${formatNumber(data.products.reduce((sum, product) => sum + product.stock, 0))} itens`,
        company: data.company.name,
        summary: [
          { label: "Produtos", value: formatNumber(data.products.length) },
          {
            label: "Itens",
            value: formatNumber(data.products.reduce((sum, product) => sum + product.stock, 0)),
          },
          {
            label: "Valor (custo)",
            value: formatCurrency(data.products.reduce((sum, product) => sum + product.stock * product.cost, 0)),
          },
          {
            label: "Estoque baixo",
            value: formatNumber(data.products.filter((product) => product.stock <= product.minStock).length),
          },
        ],
        columns: [
          { header: "Produto", width: 58 },
          { header: "SKU", width: 26 },
          { header: "Saldo", width: 16, align: "right" },
          { header: "Mín.", width: 14, align: "right" },
          { header: "Custo", width: 22, align: "right" },
          { header: "Total", width: 24, align: "right" },
        ],
        rows: [...data.products]
          .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
          .map((product) => [
            product.name,
            product.sku,
            `${formatNumber(product.stock)} ${product.unit}`,
            formatNumber(product.minStock),
            formatCurrency(product.cost),
            formatCurrency(product.stock * product.cost),
          ]),
        filename: `${reportFilename("inventario")}.pdf`,
        note: "Valores calculados pelo custo de reposição cadastrado em cada produto.",
      });
      toast.success("Inventário gerado em PDF.");
    } catch {
      toast.error("Não foi possível gerar o PDF.");
    } finally {
      setExporting(null);
    }
  };

  const exportAllData = async () => {
    setExporting("json");
    try {
      const payload = await client.exportData();
      downloadBlob(
        new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }),
        `${reportFilename("dados-estoqueia")}.json`,
      );
      toast.success("Cópia dos dados exportada.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível exportar os dados.");
    } finally {
      setExporting(null);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    router.replace("/login");
    router.refresh();
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirm.trim().toUpperCase() !== "EXCLUIR") return;
    setDeleting(true);
    try {
      await client.deleteAccount();
      await signOut().catch(() => undefined);
      toast.success("Conta e dados removidos.");
      router.replace("/");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível excluir a conta.");
      setDeleting(false);
    }
  };

  const handleResetDemo = () => {
    resetDemoDb();
    setResetOpen(false);
    toast.success("Demonstração restaurada com os dados de exemplo.");
    router.replace("/central");
    router.refresh();
  };

  const settingsTabs = [
    { value: "alertas", label: "Alertas", icon: BellRing, admin: true },
    { value: "depositos", label: "Depósitos", icon: Warehouse, admin: true },
    { value: "categorias", label: "Categorias", icon: Tags, admin: true },
    { value: "exportar", label: "Exportar", icon: Download, admin: false },
    { value: "conta", label: "Conta", icon: ShieldCheck, admin: false },
  ].filter((tab) => isAdmin || !tab.admin);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Gestão"
        title="Configurações"
        description={`Empresa ${data.company.name} · ${data.members.length} membros · ${data.warehouses.length} depósitos`}
        actions={
          isAdmin ? (
            <Button asChild variant="outline">
              <Link href="/equipe">Gerenciar equipe</Link>
            </Button>
          ) : undefined
        }
      />

      {!isAdmin ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#f0dfb9] bg-[#fdfbf3] px-3.5 py-3">
          <LockKeyhole className="mt-0.5 size-4 shrink-0 text-[#9a620f]" />
          <p className="text-[11.5px] leading-relaxed text-[#8a5a12]">
            Alertas, depósitos e categorias são gerenciados por um administrador. Aqui você pode
            exportar os seus dados e encerrar a sua conta.
          </p>
        </div>
      ) : null}

      <Tabs defaultValue={initialTab && settingsTabs.some((tab) => tab.value === initialTab) ? initialTab : (settingsTabs[0]?.value ?? "conta")} className="space-y-0">
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1 p-1">
          {settingsTabs.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value} className="gap-1.5 px-2.5 text-[11.5px]">
              <tab.icon className="size-3.5" /> {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {isAdmin ? (
          <>
            <TabsContent value="alertas" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
            <Card>
              <CardHeader>
                <CardTitle>Alertas de estoque baixo</CardTitle>
                <p className="text-[11.5px] text-muted-foreground">
                  Avise quando um produto atingir o estoque mínimo cadastrado.
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start justify-between gap-4 rounded-xl border border-line bg-[#fbfcf8] p-3.5">
                  <div className="flex items-start gap-2.5">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white text-brand-700">
                      <Mail className="size-4" />
                    </span>
                    <div>
                      <p className="text-[12.5px] font-bold text-ink">Resumo por e-mail</p>
                      <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted-foreground">
                        Lista dos produtos no limite, pronta para repor.
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={alerts.lowStockEmail}
                    onCheckedChange={(checked) => setAlerts((current) => ({ ...current, lowStockEmail: checked }))}
                    aria-label="Ativar alertas por e-mail"
                  />
                </div>

                <div className="flex items-start justify-between gap-4 rounded-xl border border-line bg-[#fbfcf8] p-3.5">
                  <div className="flex items-start gap-2.5">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white text-brand-700">
                      <MessageCircle className="size-4" />
                    </span>
                    <div>
                      <p className="text-[12.5px] font-bold text-ink">Aviso por WhatsApp</p>
                      <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted-foreground">
                        Usa o número informado abaixo como destino.
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={alerts.lowStockWhatsapp}
                    onCheckedChange={(checked) => setAlerts((current) => ({ ...current, lowStockWhatsapp: checked }))}
                    aria-label="Ativar alertas por WhatsApp"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="alert-email">E-mail para alertas</Label>
                    <Input
                      id="alert-email"
                      type="email"
                      value={alerts.alertEmail}
                      onChange={(event) => setAlerts((current) => ({ ...current, alertEmail: event.target.value }))}
                      placeholder="estoque@empresa.com.br"
                      inputMode="email"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="whatsapp">WhatsApp com DDD</Label>
                    <Input
                      id="whatsapp"
                      value={alerts.whatsappNumber}
                      onChange={(event) => setAlerts((current) => ({ ...current, whatsappNumber: event.target.value }))}
                      placeholder="(62) 99999-0000"
                      inputMode="tel"
                    />
                  </div>
                </div>

                {alertError ? (
                  <p className="rounded-xl border border-[#f1cec5] bg-[#fdf0ec] px-3 py-2 text-[11.5px] text-[#8f3823]">
                    {alertError}
                  </p>
                ) : null}

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-[10px] leading-relaxed text-muted-foreground">
                    O envio real depende do serviço de e-mail e do provedor de WhatsApp configurados no servidor.
                  </p>
                  <Button onClick={() => void saveAlerts()} loading={savingAlerts} className="shrink-0">
                    <Save className="size-4" /> Salvar preferências
                  </Button>
                </div>
              </CardContent>
            </Card>

            <div className="space-y-4">
              <Card className="border-[#d9e5cf] bg-[#f8fbf2]">
                <CardContent className="space-y-2.5 p-4">
                  <p className="flex items-center gap-1.5 text-[12px] font-bold text-ink">
                    <BellRing className="size-3.5 text-brand-700" /> Prévia do alerta
                  </p>
                  <div className="rounded-xl border border-line bg-white p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-[#9a620f]">Estoque baixo</p>
                    <p className="mt-1 text-[12px] font-bold text-ink">
                      {data.products.filter((product) => product.stock <= product.minStock).length} produtos precisam de reposição
                    </p>
                    <ul className="mt-1.5 space-y-1">
                      {data.products
                        .filter((product) => product.stock <= product.minStock)
                        .slice(0, 3)
                        .map((product) => (
                          <li key={product.id} className="flex items-center justify-between gap-2 text-[10.5px]">
                            <span className="truncate text-muted-foreground">{product.name}</span>
                            <span className="num shrink-0 font-semibold text-[#a63f27]">
                              {formatNumber(product.stock)} {product.unit}
                            </span>
                          </li>
                        ))}
                    </ul>
                  </div>
                  <p className="text-[10px] leading-relaxed text-[#5b6a54]">
                    No modo demonstração os alertas não são enviados — apenas simulados na tela.
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Quando alertar?</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 pt-0 text-[11px] leading-relaxed text-muted-foreground">
                  <p>
                    O alerta dispara quando o saldo fica <strong className="font-semibold text-ink">igual ou abaixo</strong>{" "}
                    do estoque mínimo do produto.
                  </p>
                  <p>
                    {data.products.filter((product) => product.stock <= product.minStock).length} de{" "}
                    {data.products.length} produtos estão nessa faixa agora.
                  </p>
                  <Button asChild variant="outline" size="sm" className="mt-1">
                    <Link href="/produtos?filtro=baixo">Revisar estoque baixo</Link>
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="depositos" className="space-y-4">
          <Card>
            <CardHeader className="flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <CardTitle>Depósitos e locais</CardTitle>
                <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                  Depósitos são opcionais: use se o estoque fica em mais de um lugar.
                </p>
              </div>
              <Button onClick={() => openWarehouse(null)}>
                <Plus className="size-4" /> Novo depósito
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-line">
                {data.warehouses.map((warehouse) => {
                  const stockHere = data.movements.filter((movement) => movement.warehouseId === warehouse.id).length;
                  return (
                    <div key={warehouse.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
                        <Warehouse className="size-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[12.5px] font-bold text-ink">{warehouse.name}</p>
                          {warehouse.isDefault ? <Badge variant="brand">Principal</Badge> : null}
                          {warehouse.id === data.settings.defaultWarehouseId ? (
                            <Badge variant="lime">Destino padrão</Badge>
                          ) : null}
                        </div>
                        <p className="text-[10.5px] text-muted-foreground">
                          {warehouse.city ?? "Cidade não informada"} · {stockHere} movimentações
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Editar ${warehouse.name}`}
                          onClick={() => openWarehouse(warehouse)}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Excluir ${warehouse.name}`}
                          disabled={warehouse.isDefault || data.warehouses.length <= 1}
                          onClick={() => setDeletingWarehouse(warehouse)}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-3 sm:grid-cols-2">
            <Card className="p-4">
              <p className="flex items-center gap-1.5 text-[12px] font-bold text-ink">
                <MapPin className="size-3.5 text-brand-700" /> Depósito nas movimentações
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                Cada entrada, saída ou ajuste pode indicar onde aconteceu. O histórico mostra o depósito
                ao lado do motivo.
              </p>
            </Card>
            <Card className="p-4">
              <p className="flex items-center gap-1.5 text-[12px] font-bold text-ink">
                <Building2 className="size-3.5 text-brand-700" /> Um único local?
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                Pode manter só o “Depósito Central”. Ele é o destino padrão das notas fiscais e das
                importações.
              </p>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="categorias" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Categorias do catálogo</CardTitle>
              <p className="text-[11.5px] text-muted-foreground">
                Categorias organizam os filtros do catálogo e os gráficos do dashboard.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  value={newCategory}
                  onChange={(event) => setNewCategory(event.target.value)}
                  placeholder="Nome da nova categoria"
                  aria-label="Nome da nova categoria"
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      void createCategory();
                    }
                  }}
                />
                <Button onClick={() => void createCategory()} loading={savingCategory} disabled={newCategory.trim().length < 2}>
                  <Plus className="size-4" /> Criar categoria
                </Button>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {data.categories.map((category) => {
                  const count = data.products.filter((product) => product.categoryId === category.id).length;
                  const value = data.products
                    .filter((product) => product.categoryId === category.id)
                    .reduce((sum, product) => sum + product.stock * product.cost, 0);
                  return (
                    <div key={category.id} className="flex items-center gap-3 rounded-xl border border-line bg-[#fcfdfa] p-3">
                      <span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: category.color }} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12.5px] font-semibold text-ink">{category.name}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {count} {count === 1 ? "produto" : "produtos"} · {formatCurrency(value)} em custo
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="text-[10px] leading-relaxed text-muted-foreground">
                As cores são atribuídas automaticamente entre {CATEGORY_COLORS.length} tons da identidade
                visual.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
          </>
        ) : null}

        <TabsContent value="exportar" className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              {
                title: "Catálogo em CSV",
                text: `${data.products.length} produtos com saldo, custo, preço e validade.`,
                icon: FileSpreadsheet,
                action: exportProductsCsv,
                label: "Baixar CSV",
                key: "products",
              },
              {
                title: "Movimentações em CSV",
                text: `${data.movements.length} registros com responsável e motivo.`,
                icon: FileSpreadsheet,
                action: exportMovementsCsv,
                label: "Baixar CSV",
                key: "movements",
              },
              {
                title: "Inventário em PDF",
                text: "Relatório pronto para imprimir ou enviar ao contador.",
                icon: FileText,
                action: () => void exportInventoryPdf(),
                label: "Gerar PDF",
                key: "pdf",
              },
              {
                title: "Todos os dados (JSON)",
                text: "Portabilidade LGPD: empresa, produtos, notas e histórico.",
                icon: FileJson,
                action: () => void exportAllData(),
                label: "Exportar JSON",
                key: "json",
              },
            ].map((item) => (
              <Card key={item.key} className="flex flex-col p-4">
                <span className="grid size-9 place-items-center rounded-xl bg-brand-50 text-brand-700">
                  <item.icon className="size-4" />
                </span>
                <p className="mt-2.5 text-[13px] font-bold text-ink">{item.title}</p>
                <p className="mt-0.5 flex-1 text-[11px] leading-relaxed text-muted-foreground">{item.text}</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3 w-fit"
                  onClick={item.action}
                  loading={exporting === item.key}
                >
                  <Download className="size-3.5" /> {item.label}
                </Button>
              </Card>
            ))}
          </div>

          <Card className="border-[#d9e5cf] bg-[#f8fbf2]">
            <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand-700" />
                <div>
                  <p className="text-[12px] font-bold text-ink">Seus dados, seus arquivos</p>
                  <p className="mt-0.5 max-w-lg text-[10.5px] leading-relaxed text-[#5b6a54]">
                    A exportação inclui o histórico completo. O JSON serve como cópia de portabilidade e
                    pode ser solicitado a qualquer momento.
                  </p>
                </div>
              </div>
              <Button asChild variant="outline" size="sm" className="shrink-0 bg-white">
                <Link href="/privacidade">Política de privacidade</Link>
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="conta" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Sua conta</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 pt-0">
                <div className="flex items-center gap-3">
                  <span className="grid size-11 place-items-center rounded-xl bg-ink text-[13px] font-bold text-lime">
                    {data.user.fullName
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((part) => part[0]?.toUpperCase())
                      .join("")}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-bold text-ink">{data.user.fullName}</p>
                    <p className="truncate text-[11px] text-muted-foreground">{data.user.email}</p>
                  </div>
                  <RoleBadge role={data.user.role} />
                </div>
                <div className="space-y-2 border-t border-line pt-3 text-[11.5px]">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">Empresa</span>
                    <span className="font-semibold text-ink">{data.company.name}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">CNPJ</span>
                    <span className="font-mono text-[11px] text-ink">{data.company.cnpj ?? "não informado"}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">Membro desde</span>
                    <span className="text-ink">{formatDate(data.membership.createdAt)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">Modo</span>
                    <span className="text-ink">{mode === "demo" ? "Demonstração local" : "Supabase"}</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button variant="outline" size="sm" onClick={() => void handleSignOut()}>
                    <LogOut className="size-3.5" /> Sair da conta
                  </Button>
                  {isAdmin ? (
                    <Button asChild variant="ghost" size="sm">
                      <Link href="/equipe">Equipe</Link>
                    </Button>
                  ) : null}
                  <Button asChild variant="ghost" size="sm">
                    <Link href="/ajuda">Ajuda</Link>
                  </Button>
                  {mode === "demo" ? (
                    <Button variant="ghost" size="sm" onClick={() => setResetOpen(true)}>
                      <RefreshCw className="size-3.5" /> Restaurar demonstração
                    </Button>
                  ) : null}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Privacidade e LGPD</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 pt-0 text-[11.5px] leading-relaxed text-muted-foreground">
                <p>
                  Você pode exportar todos os dados da empresa e solicitar a exclusão da conta. A
                  exclusão remove o vínculo com a empresa, o perfil e os dados pessoais.
                </p>
                <div className="flex flex-col gap-1.5">
                  <Link href="/privacidade" className="font-semibold text-brand-700 hover:underline">
                    Política de Privacidade
                  </Link>
                  <Link href="/termos" className="font-semibold text-brand-700 hover:underline">
                    Termos de Uso
                  </Link>
                  <Link href="/privacidade#lgpd" className="font-semibold text-brand-700 hover:underline">
                    Direitos do titular
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="border-[#f1cec5]">
            <CardHeader>
              <CardTitle className="text-destructive">Zona de risco</CardTitle>
              <p className="text-[11.5px] text-muted-foreground">
                Ações irreversíveis. Exporte os dados antes de continuar.
              </p>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 pt-0 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
                <p className="max-w-xl text-[11px] leading-relaxed text-muted-foreground">
                  Excluir a conta apaga seu acesso e os dados pessoais vinculados. Se você for o único
                  administrador, a empresa pode ficar sem responsável.
                </p>
              </div>
              <Button variant="destructive" onClick={() => setDeleteOpen(true)}>
                <Trash2 className="size-4" /> Excluir minha conta
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog
        open={warehouseDialog.open}
        onOpenChange={(open) => {
          if (!open) setWarehouseDialog({ open: false, editing: null });
        }}
      >
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>{warehouseDialog.editing ? "Editar depósito" : "Novo depósito"}</DialogTitle>
            <DialogDescription>
              Depósitos separam onde o estoque físico fica. O principal recebe as entradas padrão.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="warehouse-name">Nome</Label>
              <Input
                id="warehouse-name"
                value={warehouseName}
                onChange={(event) => setWarehouseName(event.target.value)}
                placeholder="Ex.: Depósito Central"
                autoFocus
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="warehouse-city" optional>Cidade</Label>
              <Input
                id="warehouse-city"
                value={warehouseCity}
                onChange={(event) => setWarehouseCity(event.target.value)}
                placeholder="Ex.: Goiânia, GO"
              />
            </div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setWarehouseDialog({ open: false, editing: null })}>
              Cancelar
            </Button>
            <Button onClick={() => void saveWarehouse()} loading={savingWarehouse}>
              <Check className="size-4" /> Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={!!deletingWarehouse}
        onOpenChange={(open) => {
          if (!open) setDeletingWarehouse(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover “{deletingWarehouse?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              As movimentações antigas continuam no histórico, mas o depósito deixa de aparecer como
              opção. O depósito principal não pode ser removido.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={savingWarehouse}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              tone="danger"
              disabled={savingWarehouse}
              onClick={(event) => {
                event.preventDefault();
                void removeWarehouse();
              }}
            >
              {savingWarehouse ? "Removendo…" : "Remover depósito"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={deleteOpen}
        onOpenChange={(open) => {
          setDeleteOpen(open);
          if (!open) setDeleteConfirm("");
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir sua conta?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação remove seu perfil e seu acesso. Para confirmar, digite{" "}
              <strong className="font-bold text-ink">EXCLUIR</strong> no campo abaixo.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="px-1">
            <Label htmlFor="delete-confirm" className="sr-only">
              Confirmação
            </Label>
            <Input
              id="delete-confirm"
              value={deleteConfirm}
              onChange={(event) => setDeleteConfirm(event.target.value)}
              placeholder="EXCLUIR"
              autoComplete="off"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              tone="danger"
              disabled={deleting || deleteConfirm.trim().toUpperCase() !== "EXCLUIR"}
              onClick={(event) => {
                event.preventDefault();
                void handleDeleteAccount();
              }}
            >
              {deleting ? "Excluindo…" : "Excluir conta e dados"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Restaurar a demonstração?</AlertDialogTitle>
            <AlertDialogDescription>
              Isso apaga as alterações que você fez neste navegador e volta aos 16 produtos, 2 notas e
              movimentações de exemplo. Útil para apresentar o produto do zero. Nada é enviado para
              servidores.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleResetDemo}>Restaurar dados de exemplo</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
