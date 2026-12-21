"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRightLeft, Building2, CheckCircle2, FileText, Gavel, Hash, MapPin, Plus, ReceiptText, Search, Settings, Target, Trash2, Truck, UserRound, Wallet } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/input";
import { useApp, useAppData } from "@/components/providers/app-provider";
import { formatCurrency, formatDate, formatNumber } from "@/lib/utils";
import type { SystemRecord, SystemRecordInput } from "@/lib/types";

const TITLES: Record<string, { title: string; subtitle: string; fields: string[] }> = {
  supplier: { title: "Fornecedores", subtitle: "Cadastre quem fornece produtos e serviços, com documento, contato e cidade.", fields: ["Documento", "Contato", "Cidade"] },
  carrier: { title: "Transportadoras", subtitle: "Transportadoras usadas nas entregas, com documento, contato e cidade.", fields: ["Documento", "Contato", "Cidade"] },
  representative: { title: "Representantes", subtitle: "Representantes comerciais e a região que cada um atende.", fields: ["Documento", "Contato", "Região"] },
  location: { title: "Localidades", subtitle: "Cidades e regiões atendidas, com UF e região de atuação.", fields: ["UF", "Região"] },
  salesplan: { title: "Plano de Vendas", subtitle: "Metas comerciais por período, responsável e observações.", fields: ["Período", "Responsável", "Observações"] },
  order: { title: "Pedidos", subtitle: "Pedidos de clientes, com valor, situação e observações.", fields: ["Cliente", "Valor do pedido", "Observações"] },
  budget: { title: "Orçamentos", subtitle: "Propostas enviadas aos clientes, com validade e situação.", fields: ["Cliente", "Validade", "Observações"] },
  tender: { title: "Painel de Licitações", subtitle: "Visão geral das licitações: órgão, número, objeto e valor.", fields: ["Órgão", "Número", "Objeto"] },
  "tender-registry": { title: "Cadastro de Licitações", subtitle: "Licitações cadastradas para acompanhamento, com modalidade e responsável.", fields: ["Órgão", "Modalidade", "Responsável"] },
  edital: { title: "Editais", subtitle: "Editais publicados, com número, objeto e prazo de participação.", fields: ["Órgão", "Número do edital", "Objeto"] },
  empenho: { title: "Empenhos", subtitle: "Empenhos e valores reservados por órgão e número.", fields: ["Órgão", "Número do empenho", "Descrição"] },
  prepedido: { title: "Pré-pedidos", subtitle: "Solicitações internas antes da formalização do pedido.", fields: ["Órgão", "Solicitante", "Itens previstos"] },
  "product-group": { title: "Grupos de Produtos", subtitle: "Agrupamentos de produtos usados em editais e propostas.", fields: ["Código do grupo", "Descrição", "Itens do grupo"] },
  payable: { title: "Contas a Pagar", subtitle: "Despesas previstas, com fornecedor, descrição, vencimento e valor.", fields: ["Fornecedor", "Descrição"] },
  receivable: { title: "Contas a Receber", subtitle: "Recebimentos previstos, com cliente, descrição, vencimento e valor.", fields: ["Cliente", "Descrição"] },
  bank: { title: "Controle Bancário", subtitle: "Contas e movimentações bancárias, com banco, agência e conta.", fields: ["Banco", "Agência/Conta"] },
  return: { title: "Devolução de Mercadorias", subtitle: "Devoluções de clientes, com motivo e situação.", fields: ["Cliente", "Motivo"] },
  credit: { title: "Crédito/Débito", subtitle: "Créditos e débitos de clientes, com descrição e valor.", fields: ["Cliente", "Descrição"] },
  numbering: { title: "Numerações", subtitle: "Sequências de numeração de documentos, com série e próximo número.", fields: ["Documento", "Série", "Próximo número"] },
  parameter: { title: "Parâmetros do Sistema", subtitle: "Configurações operacionais da empresa, com chave, valor e descrição.", fields: ["Chave", "Valor", "Descrição"] },
  "nf-parameter": { title: "Parâmetros NF", subtitle: "Configurações de notas fiscais, como CFOP padrão e série.", fields: ["Chave", "Valor", "Descrição"] },
  holiday: { title: "Feriados", subtitle: "Datas de fechamento e feriados considerados nos prazos.", fields: ["Descrição"] },
  cfop: { title: "CFOP", subtitle: "Códigos fiscais de operações e prestações, com descrição.", fields: ["Código", "Descrição"] },
  "fiscal-book": { title: "Livros Fiscais", subtitle: "Registros fiscais por período, com descrição e situação.", fields: ["Período", "Descrição"] },
  "stat-sales": { title: "Estatísticas de Vendas", subtitle: "Indicadores de vendas por período e meta." , fields: ["Período", "Meta"] },
  "stat-purchases": { title: "Estatísticas de Compras", subtitle: "Indicadores de compras por período e meta.", fields: ["Período", "Meta"] },
  "stat-compare": { title: "Comparativo", subtitle: "Comparação de indicadores entre dois períodos.", fields: ["Período A", "Período B"] },
  "stat-growth": { title: "Crescimento", subtitle: "Evolução do negócio por período e meta.", fields: ["Período", "Meta"] },
  reminder: { title: "Lembretes", subtitle: "Anotações, tarefas e compromissos com data e situação.", fields: ["Observações"] },
};

const DEFAULT_KIND = "supplier";
const FILTERS = [
  { value: "all", label: "Todos" },
  { value: "open", label: "Em aberto" },
  { value: "overdue", label: "Vencidos" },
  { value: "done", label: "Concluídos" },
] as const;

type BusinessAction = "confirm-order" | "convert-budget" | "pay" | "receive" | "open-panel" | "publish" | "use-empenho" | "set-cfop" | "open-period" | "next-number" | "apply" | "create-payable" | "schedule-delivery" | "create-salesplan" | "set-deadline" | "record-result";

const ACTIONS: Record<string, { label: string; type: BusinessAction; icon: React.ComponentType<{ className?: string }>; done: RegExp }> = {
  order: { label: "Faturar e baixar estoque", type: "confirm-order", icon: ReceiptText, done: /faturado|concluíd/i },
  budget: { label: "Converter em pedido", type: "convert-budget", icon: ArrowRightLeft, done: /convertid/i },
  payable: { label: "Pagar", type: "pay", icon: CheckCircle2, done: /pago|quitad/i },
  receivable: { label: "Receber", type: "receive", icon: CheckCircle2, done: /recebido|quitad|pago/i },
  tender: { label: "Ver painel", type: "open-panel", icon: Gavel, done: /^$/ },
  edital: { label: "Publicar edital", type: "publish", icon: FileText, done: /publicad/i },
  empenho: { label: "Registrar uso", type: "use-empenho", icon: Wallet, done: /liquidado|usado total/i },
  prepedido: { label: "Converter em pedido", type: "convert-budget", icon: ArrowRightLeft, done: /convertid/i },
  cfop: { label: "Definir como padrão", type: "set-cfop", icon: FileText, done: /^$/ },
  "fiscal-book": { label: "Abrir período", type: "open-period", icon: FileText, done: /^$/ },
  numbering: { label: "Usar próximo número", type: "next-number", icon: Hash, done: /^$/ },
  parameter: { label: "Aplicar", type: "apply", icon: Settings, done: /^$/ },
  "nf-parameter": { label: "Aplicar", type: "apply", icon: Settings, done: /^$/ },
  supplier: { label: "Criar conta a pagar", type: "create-payable", icon: Building2, done: /^$/ },
  carrier: { label: "Agendar entrega", type: "schedule-delivery", icon: Truck, done: /^$/ },
  representative: { label: "Definir meta", type: "create-salesplan", icon: UserRound, done: /^$/ },
  location: { label: "Definir prazo", type: "set-deadline", icon: MapPin, done: /^$/ },
  salesplan: { label: "Registrar resultado", type: "record-result", icon: Target, done: /concluíd/i },
};

const ACTION_DESCRIPTIONS: Record<string, string> = {
  "convert-budget": "Cria um novo pedido com os dados deste orçamento e marca o original como convertido.",
  pay: "Marca esta conta como paga e registra a data.",
  publish: "Marca o edital como publicado e registra a data.",
  "set-cfop": "Define este CFOP como padrão nos parâmetros de nota fiscal.",
  "open-period": "Cria um registro aberto no livro fiscal para o período atual.",
  "next-number": "Avança a sequência e registra o número utilizado.",
  apply: "Marca o parâmetro como ativo e registra a data de aplicação.",
  "create-payable": "Cria uma conta a pagar em aberto para este fornecedor, com vencimento em 7 dias.",
  "schedule-delivery": "Cria um lembrete de entrega para esta transportadora, com prazo de 3 dias.",
  "create-salesplan": "Cria uma meta de vendas em aberto para este representante no mês corrente.",
  "set-deadline": "Define o prazo de entrega em dias úteis para esta localidade.",
  "record-result": "Registra o valor realizado e conclui o plano de vendas.",
};

function isDone(record: SystemRecord) {
  const status = (record.status ?? "").toLowerCase();
  return /conclu|finaliz|pago|quitado|entregue/.test(status);
}

function isOverdue(record: SystemRecord) {
  return !!record.dueDate && record.dueDate < new Date().toISOString().slice(0, 10) && !isDone(record);
}

function safeExternalUrl(value: unknown) {
  const text = String(value ?? "").trim();
  return /^https?:\/\//i.test(text) ? text : null;
}

export function RegistryView({ initialKind }: { initialKind?: string }) {
  const router = useRouter();
  const data = useAppData();
  const { client, refresh } = useApp();
  const [kind, setKind] = useState(initialKind && TITLES[initialKind] ? initialKind : DEFAULT_KIND);
  const invalidKind = !!initialKind && !TITLES[initialKind];
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["value"]>("all");
  const [form, setForm] = useState({ title: "", status: "", dueDate: "", amount: "", extra: ["", "", "", ""] as string[] });
  const [action, setAction] = useState<{ type: BusinessAction; record: SystemRecord } | null>(null);
  const [actionProduct, setActionProduct] = useState("");
  const [actionQuantity, setActionQuantity] = useState("1");
  const [actionDebt, setActionDebt] = useState("");
  const [actionAmount, setActionAmount] = useState("");
  const [acting, setActing] = useState(false);
  const meta = TITLES[kind] ?? TITLES[DEFAULT_KIND];
  const actionMeta = action ? ACTIONS[action.record.kind] : undefined;

  const records = useMemo(() => {
    const term = query.trim().toLowerCase();
    return data.systemRecords
      .filter((item) => item.kind === kind)
      .filter((item) => {
        if (filter === "open") return !isDone(item);
        if (filter === "overdue") return isOverdue(item);
        if (filter === "done") return isDone(item);
        return true;
      })
      .filter((item) => !term || item.title.toLowerCase().includes(term) || Object.values(item.data).some((value) => String(value ?? "").toLowerCase().includes(term)))
      .sort((a, b) => {
        if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
        if (a.dueDate) return -1;
        if (b.dueDate) return 1;
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [data.systemRecords, kind, query, filter]);

  const allKindRecords = useMemo(() => data.systemRecords.filter((item) => item.kind === kind), [data.systemRecords, kind]);
  const openCount = allKindRecords.filter((item) => !isDone(item)).length;
  const overdueCount = allKindRecords.filter(isOverdue).length;

  const changeKind = (next: string) => {
    setKind(next);
    setQuery("");
    setFilter("all");
    router.replace(`/central/registros?tipo=${next}`);
  };

  const openNew = () => {
    setEditing(null);
    setForm({ title: "", status: "", dueDate: "", amount: "", extra: ["", "", "", ""] });
    setOpen(true);
  };

  const openEdit = (id: string) => {
    const record = allKindRecords.find((item) => item.id === id);
    if (!record) return;
    setEditing(id);
    setForm({
      title: record.title,
      status: record.status ?? "",
      dueDate: record.dueDate ?? "",
      amount: record.amount ? String(record.amount) : "",
      extra: [...meta.fields.map((_field, index) => String(record.data[`campo${index + 1}`] ?? "")), String(record.data.link ?? "")],
    });
    setOpen(true);
  };

  const save = async () => {
    if (!form.title.trim()) { toast.error("Informe o título."); return; }
    setSaving(true);
    try {
      const payload: SystemRecordInput = {
        kind,
        title: form.title,
        status: form.status || null,
        dueDate: form.dueDate || null,
        amount: form.amount ? Number(form.amount) : null,
        data: {
          ...Object.fromEntries(meta.fields.map((_field, index) => [`campo${index + 1}`, form.extra[index] || null])),
          ...(kind === "edital" ? { link: form.extra[3] || null } : {}),
        },
      };
      if (editing) await client.saveSystemRecord({ ...payload, id: editing });
      else await client.saveSystemRecord(payload);
      await refresh();
      toast.success(editing ? "Registro atualizado." : "Registro criado.");
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível salvar.");
    } finally { setSaving(false); }
  };

  const updateRecord = (record: SystemRecord, patch: { status?: string; data?: Record<string, string | number | boolean | null> }) =>
    client.saveSystemRecord({
      id: record.id,
      kind: record.kind,
      title: record.title,
      data: { ...record.data, ...patch.data },
      status: patch.status ?? record.status,
      dueDate: record.dueDate,
      amount: record.amount,
    });

  const runAction = async () => {
    if (!action) return;
    const { type, record } = action;
    setActing(true);
    try {
      if (type === "confirm-order") {
        const product = data.products.find((item) => item.id === actionProduct);
        const quantity = Number(actionQuantity);
        if (!product || !Number.isFinite(quantity) || quantity <= 0) {
          toast.error("Escolha um produto e informe uma quantidade maior que zero.");
          return;
        }
        const customer = data.customers.find((item) => item.name === String(record.data.campo1 ?? ""));
        await client.createMovement({
          productId: product.id,
          type: "saida",
          quantity,
          reason: `Baixa do ${record.title}`,
          customerId: customer?.id ?? null,
          unitCost: product.cost,
        });
        await updateRecord(record, {
          status: "Faturado",
          data: {
            produtoId: product.id,
            quantidadeBaixada: quantity,
            clienteId: customer?.id ?? null,
            faturadoEm: new Date().toISOString().slice(0, 10),
          },
        });
        toast.success(`Pedido faturado. ${quantity} ${product.unit} baixados do estoque.`);
      } else if (type === "convert-budget") {
        const customer = String(record.data.campo1 ?? "Cliente não informado");
        const sequence = String(Date.now()).slice(-4);
        await client.saveSystemRecord({
          kind: "order",
          title: `Pedido #${sequence} — ${customer}`,
          data: {
            campo1: customer,
            campo2: formatCurrency(record.amount ?? 0),
            campo3: `Convertido de ${record.title}`,
          },
          status: "Em preparo",
          amount: record.amount ?? null,
          dueDate: record.dueDate ?? null,
        });
        await updateRecord(record, { status: "Convertido", data: { convertidoEm: new Date().toISOString().slice(0, 10) } });
        toast.success("Registro convertido em pedido.");
      } else if (type === "pay") {
        await updateRecord(record, { status: "Pago", data: { pagoEm: new Date().toISOString().slice(0, 10) } });
        toast.success("Conta marcada como paga.");
      } else if (type === "receive") {
        if (actionDebt) await client.markDebtPaid(actionDebt, true);
        await updateRecord(record, {
          status: "Recebido",
          data: { recebidoEm: new Date().toISOString().slice(0, 10), debtId: actionDebt || null },
        });
        toast.success(actionDebt ? "Recebimento registrado e fiado quitado." : "Recebimento registrado.");
      } else if (type === "open-panel") {
        setAction(null);
        router.push("/central/licitacoes");
        return;
      } else if (type === "publish") {
        await updateRecord(record, { status: "Publicado", data: { publicadoEm: new Date().toISOString().slice(0, 10) } });
        toast.success("Edital marcado como publicado.");
      } else if (type === "use-empenho") {
        const used = Number(actionAmount);
        const saldo = Number(record.data.saldo ?? record.amount ?? 0);
        if (!Number.isFinite(used) || used <= 0 || used > saldo) {
          toast.error("Informe um valor válido dentro do saldo disponível.");
          return;
        }
        await updateRecord(record, {
          status: saldo - used <= 0 ? "Liquidado" : "Empenhado",
          data: { saldo: saldo - used, usado: Number(record.data.usado ?? 0) + used },
        });
        toast.success(`Uso de ${formatCurrency(used)} registrado no empenho.`);
      } else if (type === "set-cfop") {
        const code = String(record.data.campo1 ?? "").trim();
        if (!code) { toast.error("Informe o código do CFOP."); return; }
        const target = data.systemRecords.find((item) => item.kind === "nf-parameter" && item.data.campo1 === "cfop_saida");
        if (target) {
          await updateRecord(target, { status: "Ativo", data: { campo2: code, aplicadoEm: new Date().toISOString().slice(0, 10) } });
        } else {
          await client.saveSystemRecord({
            kind: "nf-parameter",
            title: "CFOP padrão de saída",
            data: { campo1: "cfop_saida", campo2: code, campo3: "Aplicado pelo cadastro de CFOP" },
            status: "Ativo",
          });
        }
        toast.success(`CFOP ${code} definido como padrão nas notas fiscais.`);
      } else if (type === "open-period") {
        const period = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(new Date());
        const title = `Livro fiscal — ${period}`;
        if (data.systemRecords.some((item) => item.kind === "fiscal-book" && item.title === title)) {
          toast.error("Este período já está aberto no livro fiscal.");
          return;
        }
        await client.saveSystemRecord({
          kind: "fiscal-book",
          title,
          data: { campo1: period, campo2: "Apuração do período" },
          status: "Em aberto",
        });
        toast.success("Período aberto no livro fiscal.");
      } else if (type === "next-number") {
        const raw = String(record.data.campo3 ?? "");
        const current = Number(raw.replace(/\D/g, ""));
        if (!Number.isFinite(current)) { toast.error("Número atual inválido."); return; }
        const next = current + 1;
        await updateRecord(record, {
          data: {
            campo3: String(next).padStart(raw.replace(/\D/g, "").length, "0"),
            ultimoNumero: next,
            usadoEm: new Date().toISOString().slice(0, 10),
          },
        });
        toast.success(`Sequência avançada. Próximo número: ${next}.`);
      } else if (type === "apply") {
        await updateRecord(record, { status: "Ativo", data: { aplicadoEm: new Date().toISOString().slice(0, 10) } });
        toast.success("Parâmetro aplicado.");
      } else if (type === "create-payable") {
        const due = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
        await client.saveSystemRecord({
          kind: "payable",
          title: `Fornecimento — ${record.title}`,
          data: { campo1: record.title, campo2: "Fornecimento/serviço a pagar" },
          status: "Pendente",
          dueDate: due,
        });
        toast.success("Conta a pagar criada para o fornecedor.");
      } else if (type === "schedule-delivery") {
        const due = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
        await client.saveSystemRecord({
          kind: "reminder",
          title: `Entrega — ${record.title}`,
          data: { campo1: `Contato: ${String(record.data.campo2 ?? "não informado")}` },
          status: "Pendente",
          dueDate: due,
        });
        toast.success("Entrega agendada nos lembretes.");
      } else if (type === "create-salesplan") {
        const period = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(new Date());
        await client.saveSystemRecord({
          kind: "salesplan",
          title: `Meta — ${record.title}`,
          data: { campo1: period, campo2: record.title, campo3: "Meta definida pelo representante" },
          status: "Ativo",
        });
        toast.success("Meta de vendas criada.");
      } else if (type === "set-deadline") {
        const days = Number(actionAmount);
        if (!Number.isFinite(days) || days <= 0) { toast.error("Informe um prazo em dias maior que zero."); return; }
        await updateRecord(record, { status: "Ativo", data: { campo3: `${days} dias úteis`, prazoDefinidoEm: new Date().toISOString().slice(0, 10) } });
        toast.success(`Prazo de ${days} dias úteis definido.`);
      } else if (type === "record-result") {
        const value = Number(actionAmount);
        if (!Number.isFinite(value) || value <= 0) { toast.error("Informe o valor realizado."); return; }
        await updateRecord(record, { status: "Concluído", data: { realizado: value, concluidoEm: new Date().toISOString().slice(0, 10) } });
        toast.success("Resultado registrado e plano concluído.");
      }
      await refresh();
      setAction(null);
      setActionProduct("");
      setActionQuantity("1");
      setActionDebt("");
      setActionAmount("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível concluir a ação.");
    } finally {
      setActing(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Central operacional" title={meta.title} description={meta.subtitle} backHref="/central"
        actions={<Button size="sm" onClick={openNew}><Plus className="size-3.5" /> Novo registro</Button>} />

      {invalidKind ? (
        <div className="rounded-xl border border-[#e8b7a8] bg-[#fdf3ef] p-4">
          <p className="text-[12.5px] font-bold text-[#8d3524]">Tipo de registro “{initialKind}” não existe.</p>
          <p className="mt-1 text-[11.5px] text-[#8d3524]/80">Escolha uma atividade válida na Central.</p>
          <Button variant="outline" size="sm" className="mt-2" onClick={() => router.push("/central")}>Voltar à central</Button>
        </div>
      ) : null}

      <div className="grid gap-2.5 sm:grid-cols-3">
        {[
          { label: "Total", value: allKindRecords.length, hint: "registros nesta atividade" },
          { label: "Em aberto", value: openCount, hint: "aguardando conclusão" },
          { label: "Vencidos", value: overdueCount, hint: "prazo expirado" },
        ].map((item) => (
          <Card key={item.label}>
            <CardContent className="p-4">
              <p className="text-[10px] font-extrabold uppercase tracking-wide text-muted-foreground">{item.label}</p>
              <p className="num mt-1 text-2xl font-extrabold text-ink">{item.value}</p>
              <p className="text-[10.5px] text-muted-foreground">{item.hint}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Select value={kind} onChange={(event) => changeKind(event.target.value)} aria-label="Tipo de registro" className="w-full sm:max-w-xs">
          {Object.entries(TITLES).map(([key, value]) => <option key={key} value={key}>{value.title}</option>)}
        </Select>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar nesta atividade" aria-label="Buscar registros" className="pl-9" />
        </div>
        <Select value={filter} onChange={(event) => setFilter(event.target.value as (typeof FILTERS)[number]["value"])} aria-label="Filtrar por situação" className="w-full sm:w-44">
          {FILTERS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
        </Select>
      </div>

      {records.length ? (
        <div className="grid gap-3 md:grid-cols-2">
          {records.map((record) => (
            <Card key={record.id} className={isOverdue(record) ? "border-[#e8b7a8]" : undefined}>
              <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="text-[13px] font-bold text-ink">{record.title}</p>
                  {meta.fields.map((field, fieldIndex) => record.data[`campo${fieldIndex + 1}`] ? (
                    <p key={field} className="text-[11px] text-muted-foreground">{field}: {String(record.data[`campo${fieldIndex + 1}`])}</p>
                  ) : null)}
                  {kind === "location" && record.data.prazoDefinidoEm ? (
                    <p className="mt-1 text-[11px] font-bold text-brand-700">Prazo: {String(record.data.campo3 ?? "")}</p>
                  ) : null}
                  {kind === "empenho" && record.data.saldo !== undefined ? (
                    <p className="mt-1 text-[11px] font-bold text-brand-700">Saldo disponível: {formatCurrency(Number(record.data.saldo))}</p>
                  ) : null}
                  {safeExternalUrl(record.data.link) ? (
                    <a href={safeExternalUrl(record.data.link)!} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-brand-700 hover:underline">
                      <FileText className="size-3" /> Abrir edital
                    </a>
                  ) : null}
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    {record.status ? <Badge variant={isDone(record) ? "lime" : "brand"}>{record.status}</Badge> : null}
                    {record.dueDate ? <span className="text-[10px] text-muted-foreground">{isOverdue(record) ? "Venceu em" : "Vence"} {formatDate(record.dueDate)}</span> : null}
                    {record.amount ? <span className="num text-[11px] font-bold text-ink">{formatCurrency(record.amount)}</span> : null}
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap gap-1">
                  {ACTIONS[kind] && !ACTIONS[kind].done.test(record.status ?? "") ? (
                    <Button size="sm" onClick={() => {
                    if (ACTIONS[kind].type === "open-panel") { router.push("/central/licitacoes"); return; }
                    setAction({ type: ACTIONS[kind].type, record });
                    setActionProduct("");
                    setActionQuantity("1");
                    setActionDebt("");
                    setActionAmount("");
                  }}>
                      {ACTIONS[kind].label}
                    </Button>
                  ) : null}
                  <Button variant="ghost" size="sm" onClick={() => openEdit(record.id)}>Editar</Button>
                  <Button variant="ghost" size="icon-sm" aria-label={`Excluir ${record.title}`} onClick={() => void client.deleteSystemRecord(record.id).then(() => refresh())}><Trash2 className="size-3.5" /></Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-line p-8 text-center">
          <p className="text-[13px] font-bold text-ink">{query || filter !== "all" ? "Nenhum registro com esses filtros" : `Nenhum registro em ${meta.title}`}</p>
          <p className="mt-1 text-[11.5px] text-muted-foreground">{query || filter !== "all" ? "Ajuste a busca ou o filtro para ver mais resultados." : "Cadastre o primeiro registro desta área."}</p>
          <Button size="sm" className="mt-3" onClick={openNew}><Plus className="size-3.5" /> Novo registro</Button>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Editar registro" : `Novo em ${meta.title}`}</DialogTitle><DialogDescription>Preencha os dados. Tudo fica isolado por empresa.</DialogDescription></DialogHeader>
          <DialogBody className="space-y-3">
            <div className="space-y-1.5"><Label htmlFor="reg-title">Título *</Label><Input id="reg-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
            {meta.fields.map((field, index) => (
              <div key={field} className="space-y-1.5"><Label htmlFor={`reg-extra-${index}`}>{field}</Label>{index === 2 && field === "Observações" ? <Textarea id={`reg-extra-${index}`} value={form.extra[index]} onChange={(e) => setForm({ ...form, extra: form.extra.map((v, i) => i === index ? e.target.value : v) })} /> : <Input id={`reg-extra-${index}`} value={form.extra[index]} onChange={(e) => setForm({ ...form, extra: form.extra.map((v, i) => i === index ? e.target.value : v) })} />}</div>
            ))}
            {kind === "edital" ? (
              <div className="space-y-1.5">
                <Label htmlFor="reg-link" optional>Link do edital</Label>
                <Input id="reg-link" value={form.extra[3]} onChange={(e) => setForm({ ...form, extra: form.extra.map((v, i) => i === 3 ? e.target.value : v) })} placeholder="https://..." inputMode="url" />
              </div>
            ) : null}
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5"><Label htmlFor="reg-status" optional>Situação</Label><Input id="reg-status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} placeholder="Ativo / Pendente" /></div>
              <div className="space-y-1.5"><Label htmlFor="reg-date" optional>Vencimento</Label><Input id="reg-date" type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></div>
              <div className="space-y-1.5"><Label htmlFor="reg-amount" optional>Valor</Label><Input id="reg-amount" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} inputMode="decimal" /></div>
            </div>
          </DialogBody>
          <DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button><Button onClick={() => void save()} loading={saving}>Salvar</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!action} onOpenChange={(value) => { if (!value) setAction(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{actionMeta?.label ?? "Confirmar ação"}</DialogTitle>
            <DialogDescription>{action?.record.title}</DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-3">
            {action?.type === "confirm-order" ? (
              <>
                <p className="text-[12px] leading-relaxed text-muted-foreground">Escolha o produto e a quantidade. Uma saída será registrada no estoque e o pedido será faturado.</p>
                <div className="space-y-1.5">
                  <Label htmlFor="action-product">Produto *</Label>
                  <Select value={actionProduct} onChange={(event) => setActionProduct(event.target.value)} aria-label="Produto da baixa">
                    <option value="">Selecione um produto</option>
                    {data.products.map((product) => (
                      <option key={product.id} value={product.id}>{product.name} — {formatNumber(product.stock)} {product.unit} em estoque</option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="action-qty">Quantidade *</Label>
                  <Input id="action-qty" value={actionQuantity} onChange={(event) => setActionQuantity(event.target.value)} inputMode="decimal" />
                </div>
                {action.record.data.campo1 ? <p className="text-[11.5px] text-muted-foreground">Cliente: {String(action.record.data.campo1)}</p> : null}
              </>
            ) : null}

            {action?.type === "receive" ? (
              <>
                <p className="text-[12px] leading-relaxed text-muted-foreground">Opcional: vincule um fiado em aberto para quitá-lo junto com o recebimento.</p>
                <div className="space-y-1.5">
                  <Label htmlFor="action-debt" optional>Fiado</Label>
                  <Select value={actionDebt} onChange={(event) => setActionDebt(event.target.value)} aria-label="Fiado a quitar">
                    <option value="">Nenhum fiado</option>
                    {data.debts.filter((debt) => debt.status !== "paid").map((debt) => (
                      <option key={debt.id} value={debt.id}>{debt.customerName} — {formatCurrency(debt.amount)}</option>
                    ))}
                  </Select>
                </div>
              </>
            ) : null}

            {action && (action.type === "set-deadline" || action.type === "record-result") ? (
              <div className="space-y-1.5">
                <Label htmlFor="action-value">{action.type === "set-deadline" ? "Prazo em dias úteis *" : "Valor realizado (R$) *"}</Label>
                <Input id="action-value" value={actionAmount} onChange={(event) => setActionAmount(event.target.value)} inputMode="decimal" />
              </div>
            ) : null}

            {action?.type === "use-empenho" ? (
              <>
                <p className="text-[12px] leading-relaxed text-muted-foreground">Informe o valor utilizado. Saldo disponível: {formatCurrency(Number(action.record.data.saldo ?? action.record.amount ?? 0))}.</p>
                <div className="space-y-1.5">
                  <Label htmlFor="action-amount">Valor do uso *</Label>
                  <Input id="action-amount" value={actionAmount} onChange={(event) => setActionAmount(event.target.value)} inputMode="decimal" />
                </div>
              </>
            ) : null}

            {action && ACTION_DESCRIPTIONS[action.type] ? (
              <p className="text-[12px] leading-relaxed text-muted-foreground">{ACTION_DESCRIPTIONS[action.type]}</p>
            ) : null}
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAction(null)}>Cancelar</Button>
            <Button onClick={() => void runAction()} loading={acting}>Confirmar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
