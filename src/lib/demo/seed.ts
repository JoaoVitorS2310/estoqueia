import type {
  Category,
  Company,
  CompanySettings,
  Customer,
  CustomerDebt,
  Invite,
  Invoice,
  InvoiceItem,
  Membership,
  Movement,
  Product,
  Profile,
  SystemRecord,
  Warehouse,
} from "@/lib/types";

export const DEMO_VERSION = 5;
export const DEMO_STORAGE_KEY = "estoqueia.demo.db.v5";
export const DEMO_ADMIN_EMAIL = "demo@estoqueia.com.br";
export const DEMO_ADMIN_PASSWORD = "estoqueia123";

export type DemoDb = {
  version: number;
  company: Company;
  profiles: Profile[];
  memberships: Membership[];
  categories: Category[];
  warehouses: Warehouse[];
  products: Product[];
  movements: Movement[];
  customers: Customer[];
  debts: CustomerDebt[];
  systemRecords: SystemRecord[];
  invoices: Invoice[];
  invoiceItems: InvoiceItem[];
  settings: CompanySettings;
  invites: Invite[];
};

const COMPANY_ID = "8f1c2a10-0001-4a7e-9c3e-000000000001";
const ADMIN_ID = "a0000000-0000-4000-8000-000000000001";
const OPERATOR_ID = "a0000000-0000-4000-8000-000000000002";

function iso(date: Date) {
  return date.toISOString();
}

function daysAgo(days: number, hour = 10, minute = 0) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, minute, 0, 0);
  return date;
}

function dateOnly(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function id(prefix: string, n: number) {
  return `${prefix}-0000-4000-8000-${String(n).padStart(12, "0")}`;
}

const categories: Category[] = [
  { id: "c0000000-0000-4000-8000-000000000001", companyId: COMPANY_ID, name: "Bebidas", color: "#b7791f" },
  { id: "c0000000-0000-4000-8000-000000000002", companyId: COMPANY_ID, name: "Papelaria", color: "#3b6ea5" },
  { id: "c0000000-0000-4000-8000-000000000003", companyId: COMPANY_ID, name: "Limpeza", color: "#0e7c66" },
  { id: "c0000000-0000-4000-8000-000000000004", companyId: COMPANY_ID, name: "Informática", color: "#4f5da8" },
  { id: "c0000000-0000-4000-8000-000000000005", companyId: COMPANY_ID, name: "Escritório", color: "#7a5aa6" },
  { id: "c0000000-0000-4000-8000-000000000006", companyId: COMPANY_ID, name: "EPI", color: "#c26a2e" },
];

const warehouses: Warehouse[] = [
  { id: "w0000000-0000-4000-8000-000000000001", companyId: COMPANY_ID, name: "Depósito Central", city: "Goiânia, GO", isDefault: true },
  { id: "w0000000-0000-4000-8000-000000000002", companyId: COMPANY_ID, name: "Loja Centro", city: "Goiânia, GO", isDefault: false },
];

type SeedProduct = Omit<Product, "id" | "companyId" | "createdAt" | "updatedAt" | "deletedAt"> & {
  id: string;
  createdAt: string;
};

function product(
  n: number,
  data: {
    name: string;
    description: string;
    sku: string;
    barcode: string | null;
    categoryId: string;
    unit: Product["unit"];
    cost: number;
    price: number;
    stock: number;
    minStock: number;
    imageUrl?: string | null;
    expiryDate?: string | null;
    createdAtDays?: number;
  },
): SeedProduct {
  const createdAt = iso(daysAgo(data.createdAtDays ?? 120 - n * 4));
  return {
    id: id("b0000000", n),
    name: data.name,
    description: data.description,
    sku: data.sku,
    barcode: data.barcode,
    categoryId: data.categoryId,
    unit: data.unit,
    cost: data.cost,
    price: data.price,
    stock: data.stock,
    minStock: data.minStock,
    expiryDate: data.expiryDate ?? null,
    imageUrl: data.imageUrl ?? null,
    gallery: data.imageUrl ? [data.imageUrl] : [],
    createdAt,
  };
}

const seededProducts: SeedProduct[] = [
  product(1, {
    name: "Café Torrado e Moído 500g",
    description: "Café especial torrado médio, embalagem a vácuo de 500g. Origem Cerrado Mineiro.",
    sku: "CAF-500",
    barcode: "7896005801234",
    categoryId: categories[0].id,
    unit: "un",
    cost: 14.9,
    price: 24.9,
    stock: 42,
    minStock: 20,
    imageUrl: "/produtos/cafe.svg",
    expiryDate: dateOnly(210),
  }),
  product(2, {
    name: "Água Mineral 500ml — fardo 12",
    description: "Fardo com 12 garrafas de água mineral sem gás, 500ml cada.",
    sku: "AGUA-F12",
    barcode: "7891234000012",
    categoryId: categories[0].id,
    unit: "pct",
    cost: 8.4,
    price: 15.9,
    stock: 8,
    minStock: 10,
    imageUrl: "/produtos/agua.svg",
    expiryDate: dateOnly(320),
  }),
  product(3, {
    name: "Papel A4 75g — resma 500 folhas",
    description: "Resma de papel sulfite A4 75g, 500 folhas, alvura 96%.",
    sku: "PAP-A4",
    barcode: "7894561230037",
    categoryId: categories[1].id,
    unit: "pct",
    cost: 18.9,
    price: 29.9,
    stock: 120,
    minStock: 30,
    imageUrl: "/produtos/papel.svg",
  }),
  product(4, {
    name: "Caneta Esferográfica Azul",
    description: "Caneta esferográfica ponta média 1.0mm, tinta azul.",
    sku: "CAN-AZ",
    barcode: "7894561230105",
    categoryId: categories[1].id,
    unit: "un",
    cost: 0.85,
    price: 2.5,
    stock: 350,
    minStock: 100,
  }),
  product(5, {
    name: "Detergente Neutro 500ml",
    description: "Detergente líquido neutro, remove gordura sem agredir as mãos.",
    sku: "DET-500",
    barcode: "7891024030015",
    categoryId: categories[2].id,
    unit: "un",
    cost: 2.2,
    price: 4.9,
    stock: 64,
    minStock: 24,
    imageUrl: "/produtos/limpeza.svg",
  }),
  product(6, {
    name: "Álcool 70% 1L",
    description: "Álcool etílico hidratado 70%, frasco de 1 litro.",
    sku: "ALC-70",
    barcode: "7891024030022",
    categoryId: categories[2].id,
    unit: "l",
    cost: 6.5,
    price: 12.9,
    stock: 18,
    minStock: 24,
    imageUrl: "/produtos/limpeza.svg",
    expiryDate: dateOnly(110),
  }),
  product(7, {
    name: "Papel Toalha Interfolhado",
    description: "Pacote com 1.000 folhas, papel toalha interfolhado branco.",
    sku: "TOA-1000",
    barcode: "7891024030039",
    categoryId: categories[2].id,
    unit: "pct",
    cost: 3.1,
    price: 6.5,
    stock: 46,
    minStock: 20,
  }),
  product(8, {
    name: "Notebook 14\" i5 16GB",
    description: "Notebook corporativo, Intel Core i5, 16GB RAM, SSD 512GB, tela 14\" Full HD.",
    sku: "NB-I5-16",
    barcode: "7899876543210",
    categoryId: categories[3].id,
    unit: "un",
    cost: 2890,
    price: 3899,
    stock: 6,
    minStock: 3,
    imageUrl: "/produtos/tech.svg",
  }),
  product(9, {
    name: "Mouse Sem Fio",
    description: "Mouse óptico sem fio 2.4GHz, design ergonômico, pilha inclusa.",
    sku: "MOU-SF",
    barcode: "7899876543227",
    categoryId: categories[3].id,
    unit: "un",
    cost: 38,
    price: 79.9,
    stock: 22,
    minStock: 10,
    imageUrl: "/produtos/tech.svg",
  }),
  product(10, {
    name: "Cabo HDMI 2 metros",
    description: "Cabo HDMI 2.0, 2 metros, suporte 4K 60Hz.",
    sku: "CAB-HDMI-2",
    barcode: "7899876543234",
    categoryId: categories[3].id,
    unit: "un",
    cost: 12,
    price: 34.9,
    stock: 4,
    minStock: 8,
  }),
  product(11, {
    name: "Cadeira Escritório Ergo",
    description: "Cadeira ergonômica com apoio de braço regulável e encosto em tela.",
    sku: "CAD-ERGO",
    barcode: "7895550001112",
    categoryId: categories[4].id,
    unit: "un",
    cost: 420,
    price: 699,
    stock: 9,
    minStock: 4,
    imageUrl: "/produtos/escritorio.svg",
  }),
  product(12, {
    name: "Luvas de Látex M — caixa 100",
    description: "Caixa com 100 luvas de látex descartáveis, tamanho M, sem pó.",
    sku: "LUV-M-100",
    barcode: "7891112223334",
    categoryId: categories[5].id,
    unit: "cx",
    cost: 24,
    price: 42,
    stock: 3,
    minStock: 6,
  }),
  product(13, {
    name: "Álcool em Gel 500ml",
    description: "Álcool em gel 70% com hidratante, bombona de 500ml.",
    sku: "ALC-GEL-500",
    barcode: "7891024030046",
    categoryId: categories[2].id,
    unit: "un",
    cost: 5.2,
    price: 11.9,
    stock: 30,
    minStock: 12,
    expiryDate: dateOnly(17),
  }),
  product(14, {
    name: "Grampeador 26/6",
    description: "Grampeador metálico de mesa, até 25 folhas, grampos 26/6.",
    sku: "GRA-266",
    barcode: "7894445556667",
    categoryId: categories[4].id,
    unit: "un",
    cost: 16.5,
    price: 32.9,
    stock: 11,
    minStock: 5,
    imageUrl: "/produtos/escritorio.svg",
  }),
  product(15, {
    name: "Café em Grãos 1kg",
    description: "Café em grãos 100% arábica, torra média clara, pacote de 1kg.",
    sku: "CAF-GR-1K",
    barcode: "7896005801241",
    categoryId: categories[0].id,
    unit: "kg",
    cost: 38,
    price: 62.9,
    stock: 0,
    minStock: 5,
    imageUrl: "/produtos/cafe.svg",
  }),
  product(16, {
    name: "Bloco de Anotações A5",
    description: "Bloco pautado A5, 80 folhas, capa kraft.",
    sku: "BLO-A5",
    barcode: "7894561230174",
    categoryId: categories[1].id,
    unit: "un",
    cost: 4.2,
    price: 9.9,
    stock: 28,
    minStock: 12,
  }),
];

const products: Product[] = seededProducts.map((p) => ({
  ...p,
  companyId: COMPANY_ID,
  updatedAt: iso(daysAgo(2, 15, 20)),
  deletedAt: null,
}));

const profiles: Profile[] = [
  {
    id: ADMIN_ID,
    fullName: "João Vitor",
    email: DEMO_ADMIN_EMAIL,
    phone: "(62) 99900-0894",
    avatarUrl: null,
    createdAt: iso(daysAgo(240)),
  },
  {
    id: OPERATOR_ID,
    fullName: "Maria Souza",
    email: "maria@casaverde.com.br",
    phone: "(62) 98888-1122",
    avatarUrl: null,
    createdAt: iso(daysAgo(96)),
  },
];

const memberships: Membership[] = [
  {
    id: id("m0000000", 1),
    companyId: COMPANY_ID,
    userId: ADMIN_ID,
    role: "admin",
    status: "active",
    createdAt: iso(daysAgo(240)),
    profile: profiles[0],
  },
  {
    id: id("m0000000", 2),
    companyId: COMPANY_ID,
    userId: OPERATOR_ID,
    role: "operador",
    status: "active",
    createdAt: iso(daysAgo(96)),
    profile: profiles[1],
  },
];

const movements: Movement[] = [];
let movementCounter = 1;

function addMovement(
  product: Product,
  type: Movement["type"],
  quantity: number,
  days: number,
  opts: {
    previousStock: number;
    newStock: number;
    reason?: string;
    user?: Profile;
    invoiceId?: string;
    invoiceNumber?: string;
    warehouseId?: string;
    unitCost?: number;
    hour?: number;
  },
) {
  const warehouse = warehouses.find((w) => w.id === (opts.warehouseId ?? warehouses[0].id));
  const user = opts.user ?? profiles[movementCounter % 2 === 0 ? 1 : 0];
  const movement: Movement = {
    id: id("d0000000", movementCounter++),
    companyId: COMPANY_ID,
    productId: product.id,
    productName: product.name,
    warehouseId: warehouse?.id ?? null,
    warehouseName: warehouse?.name ?? null,
    type,
    quantity,
    previousStock: opts.previousStock,
    newStock: opts.newStock,
    unitCost: opts.unitCost ?? product.cost,
    reason: opts.reason ?? null,
    invoiceId: opts.invoiceId ?? null,
    invoiceNumber: opts.invoiceNumber ?? null,
    userId: user.id,
    userName: user.fullName,
    createdAt: iso(daysAgo(days, opts.hour ?? 9 + (movementCounter % 8), 12)),
  };
  movements.push(movement);
  return movement;
}

for (const [index, p] of products.entries()) {
  const dayBase = 44 - (index % 6) * 5;
  const qtyIn1 = Math.max(4, Math.round(p.stock * 0.6) + 6);
  const qtyOut1 = Math.max(1, Math.round(p.stock * 0.18));
  const qtyIn2 = Math.max(2, Math.round(p.stock * 0.22) + 2);
  const qtyOut2 = Math.max(1, Math.round(p.stock * 0.12));

  const events: Array<{ type: Movement["type"]; qty: number; days: number }> = [
    { type: "entrada", qty: qtyIn1, days: dayBase },
    { type: "saida", qty: qtyOut1, days: Math.max(dayBase - 9, 3) },
    { type: "entrada", qty: qtyIn2, days: Math.max(dayBase - 20, 2) },
  ];
  if (index % 5 === 0) {
    events.push({ type: "perda", qty: 1, days: Math.max(dayBase - 26, 4) });
  }
  if (index % 7 === 0) {
    events.push({ type: "devolucao", qty: 2, days: 1 });
  }
  events.push({ type: "saida", qty: qtyOut2, days: 0 });
  events.sort((a, b) => b.days - a.days);

  const net = events.reduce(
    (sum, event) =>
      sum + (event.type === "saida" || event.type === "perda" ? -event.qty : event.qty),
    0,
  );
  let running = Math.max(p.stock - net, 0);

  for (const event of events) {
    const previous = running;
    let qty = event.qty;
    const isOut = event.type === "saida" || event.type === "perda";
    if (isOut) qty = Math.min(qty, running);
    if (qty <= 0) continue;
    running = isOut ? running - qty : running + qty;
    addMovement(p, event.type, qty, event.days, {
      previousStock: previous,
      newStock: running,
      reason:
        event.type === "perda"
          ? "Embalagem danificada no transporte"
          : event.type === "devolucao"
            ? "Devolução de cliente"
            : event.type === "saida"
              ? "Venda no balcão"
              : "Reposição de fornecedor",
      user: profiles[event.type === "saida" ? 1 : 0],
    });
  }

  if (running !== p.stock) {
    addMovement(p, "ajuste", p.stock - running, 0, {
      previousStock: running,
      newStock: p.stock,
      reason: "Ajuste de inventário",
      user: profiles[0],
    });
  }
}

// Clientes e histórico de compras (saídas reais vinculadas ao cliente).
const customers: Customer[] = [
  {
    id: id("u0000000", 1),
    companyId: COMPANY_ID,
    name: "Escola Estrela do Cerrado",
    document: "23.456.789/0001-01",
    phone: "(62) 3241-8877",
    email: "compras@escolastrela.com.br",
    notes: "Cliente recorrente — material escolar e papelaria.",
    createdAt: iso(daysAgo(180)),
  },
  {
    id: id("u0000000", 2),
    companyId: COMPANY_ID,
    name: "Clínica Saúde+",
    document: "34.567.890/0001-12",
    phone: "(62) 3255-1200",
    email: "contato@clinicasaudeplus.com.br",
    notes: "Compra mensal de EPIs e produtos de limpeza.",
    createdAt: iso(daysAgo(150)),
  },
  {
    id: id("u0000000", 3),
    companyId: COMPANY_ID,
    name: "Escritório Prime Contabilidade",
    document: "45.678.901/0001-23",
    phone: "(62) 3222-3344",
    email: "financeiro@primecontabilidade.com.br",
    notes: "Pagamento em 30 dias. Prefere receber proposta por e-mail.",
    createdAt: iso(daysAgo(120)),
  },
  {
    id: id("u0000000", 4),
    companyId: COMPANY_ID,
    name: "Hospital Santa Helena",
    document: "56.789.012/0001-34",
    phone: "(62) 3355-9900",
    email: "suprimentos@hospitalsantahelena.com.br",
    notes: "Participa de licitações e pregões com frequência.",
    createdAt: iso(daysAgo(90)),
  },
  {
    id: id("u0000000", 5),
    companyId: COMPANY_ID,
    name: "Joana Prado Almeida",
    document: "789.456.123-00",
    phone: "(62) 99988-7766",
    email: "joana.prado@email.com",
    notes: "Cliente de balcão — compras pequenas e pagamento à vista.",
    createdAt: iso(daysAgo(60)),
  },
];

const customerLinks: Array<{ customerIndex: number; productIndex: number }> = [
  { customerIndex: 0, productIndex: 2 },
  { customerIndex: 0, productIndex: 3 },
  { customerIndex: 1, productIndex: 6 },
  { customerIndex: 1, productIndex: 11 },
  { customerIndex: 2, productIndex: 7 },
  { customerIndex: 2, productIndex: 8 },
  { customerIndex: 3, productIndex: 4 },
  { customerIndex: 3, productIndex: 5 },
  { customerIndex: 4, productIndex: 0 },
  { customerIndex: 4, productIndex: 15 },
];

for (const link of customerLinks) {
  const product = products[link.productIndex];
  const movement = movements.find(
    (m) => m.productId === product.id && m.type === "saida" && !m.customerId,
  );
  if (!movement) continue;
  const customer = customers[link.customerIndex];
  movement.customerId = customer.id;
  movement.customerName = customer.name;
  movement.reason = `Venda para ${customer.name}`;
}

const debts: CustomerDebt[] = [
  {
    id: id("v0000000", 1),
    companyId: COMPANY_ID,
    customerId: customers[0].id,
    customerName: customers[0].name,
    description: "Material escolar — pedido #1042",
    amount: 1480,
    dueDate: dateOnly(-8),
    paidAt: null,
    status: "open",
    notes: "Aguardando pagamento; já contactado por telefone.",
    createdAt: iso(daysAgo(20)),
  },
  {
    id: id("v0000000", 2),
    companyId: COMPANY_ID,
    customerId: customers[2].id,
    customerName: customers[2].name,
    description: "Papelaria e informática — pedido #1039",
    amount: 2315,
    dueDate: dateOnly(-12),
    paidAt: null,
    status: "open",
    notes: "Fatura vencida, negociação em andamento.",
    createdAt: iso(daysAgo(35)),
  },
  {
    id: id("v0000000", 3),
    companyId: COMPANY_ID,
    customerId: customers[1].id,
    customerName: customers[1].name,
    description: "EPIs e limpeza — pedido #1041",
    amount: 890.5,
    dueDate: dateOnly(-5),
    paidAt: iso(daysAgo(2)),
    status: "paid",
    notes: "Quitado por PIX — comprovante arquivado.",
    createdAt: iso(daysAgo(12)),
  },
];

type SeedSystemRecordOptions = {
  status?: string | null;
  dueDate?: string | null;
  amount?: number | null;
  days?: number;
};

function sysRecord(
  n: number,
  kind: string,
  title: string,
  data: Record<string, string | number | boolean | null>,
  opts: SeedSystemRecordOptions = {},
): SystemRecord {
  return {
    id: id("s0000000", n),
    companyId: COMPANY_ID,
    kind,
    title,
    data,
    status: opts.status ?? null,
    dueDate: opts.dueDate ?? null,
    amount: opts.amount ?? null,
    createdAt: iso(daysAgo(opts.days ?? 100 - n)),
  };
}

const systemRecords: SystemRecord[] = [
  // Cadastro — fornecedores (Documento, Contato, Cidade)
  sysRecord(1, "supplier", "Distribuidora Aurora Ltda", {
    campo1: "45.678.912/0001-33", campo2: "(62) 3244-8820", campo3: "Goiânia, GO",
  }, { status: "Ativo", days: 200 }),
  sysRecord(2, "supplier", "Papel & Cia Comércio", {
    campo1: "12.345.678/0001-90", campo2: "(62) 3225-1170", campo3: "Goiânia, GO",
  }, { status: "Ativo", days: 180 }),
  sysRecord(3, "supplier", "Agroverde Insumos AG", {
    campo1: "09.876.543/0001-21", campo2: "(62) 3571-4400", campo3: "Anápolis, GO",
  }, { status: "Em análise", days: 70 }),

  // Cadastro — transportadoras (Documento, Contato, Cidade)
  sysRecord(4, "carrier", "TransGoiás Transportes", {
    campo1: "27.114.598/0001-06", campo2: "(62) 3291-7700", campo3: "Goiânia, GO",
  }, { status: "Ativo", days: 160 }),
  sysRecord(5, "carrier", "RodoRápido Express", {
    campo1: "33.220.117/0001-84", campo2: "(62) 3288-0091", campo3: "Aparecida de Goiânia, GO",
  }, { status: "Ativo", days: 140 }),
  sysRecord(6, "carrier", "Entrega Certa Logística", {
    campo1: "41.009.883/0001-52", campo2: "(62) 3344-5566", campo3: "Goiânia, GO",
  }, { status: "Ativo", days: 95 }),

  // Cadastro — representantes (Documento, Contato, Região)
  sysRecord(7, "representative", "Carlos Henrique Mendes", {
    campo1: "123.456.789-09", campo2: "(62) 99911-2233", campo3: "Goiânia e região",
  }, { status: "Ativo", days: 150 }),
  sysRecord(8, "representative", "Ana Paula Ferreira", {
    campo1: "987.654.321-00", campo2: "(62) 99844-7788", campo3: "Anápolis e entorno",
  }, { status: "Ativo", days: 130 }),
  sysRecord(9, "representative", "Rafael Costa Lima", {
    campo1: "456.789.123-11", campo2: "(62) 99123-4455", campo3: "Sul de Goiás",
  }, { status: "Ativo", days: 88 }),

  // Cadastro — localidades (UF, Região)
  sysRecord(10, "location", "Goiânia", { campo1: "GO", campo2: "Centro-Oeste" }, { status: "Atendida", days: 190 }),
  sysRecord(11, "location", "Anápolis", { campo1: "GO", campo2: "Centro-Oeste" }, { status: "Atendida", days: 175 }),
  sysRecord(12, "location", "Rio Verde", { campo1: "GO", campo2: "Sudoeste" }, { status: "Em expansão", days: 60 }),

  // Cadastro — plano de vendas (Período, Responsável, Observações)
  sysRecord(13, "salesplan", "Plano de Vendas 2026 — 1º semestre", {
    campo1: "Jan/2026 a Jun/2026", campo2: "João Vitor",
    campo3: "Foco em clientes da região metropolitana de Goiânia.",
  }, { status: "Em andamento", amount: 180000, dueDate: dateOnly(120), days: 170 }),
  sysRecord(14, "salesplan", "Plano de Vendas 2026 — 2º semestre", {
    campo1: "Jul/2026 a Dez/2026", campo2: "Maria Souza",
    campo3: "Expansão comercial para Anápolis e Rio Verde.",
  }, { status: "Planejado", amount: 220000, dueDate: dateOnly(200), days: 120 }),
  sysRecord(15, "salesplan", "Campanha de Natal 2026", {
    campo1: "Nov/2026 a Dez/2026", campo2: "João Vitor",
    campo3: "Promoção de papelaria, limpeza e cafés.",
  }, { status: "Em andamento", amount: 45000, dueDate: dateOnly(45), days: 40 }),

  // Faturamento — pedidos (Cliente, Valor, Observações)
  sysRecord(16, "order", "Pedido #1042 — Escola Estrela do Cerrado", {
    campo1: "Escola Estrela do Cerrado", campo2: "R$ 1.480,00",
    campo3: "Material escolar. Entrega concluída.",
  }, { status: "Faturado", amount: 1480, dueDate: dateOnly(-10), days: 18 }),
  sysRecord(17, "order", "Pedido #1043 — Clínica Saúde+", {
    campo1: "Clínica Saúde+", campo2: "R$ 890,50",
    campo3: "EPIs e limpeza. Entrega agendada.",
  }, { status: "Em preparo", amount: 890.5, dueDate: dateOnly(3), days: 6 }),
  sysRecord(18, "order", "Pedido #1044 — Escritório Prime Contabilidade", {
    campo1: "Escritório Prime Contabilidade", campo2: "R$ 2.315,00",
    campo3: "Aguardando aprovação de crédito.",
  }, { status: "Pendente", amount: 2315, dueDate: dateOnly(12), days: 3 }),

  // Faturamento — orçamentos (Cliente, Validade, Observações)
  sysRecord(19, "budget", "Orçamento #221 — Prefeitura de Goiânia", {
    campo1: "Prefeitura de Goiânia", campo2: "31/12/2026",
    campo3: "Fornecimento de material de limpeza para unidades de saúde.",
  }, { status: "Aguardando", amount: 18500, dueDate: dateOnly(30), days: 12 }),
  sysRecord(20, "budget", "Orçamento #222 — Hospital Santa Helena", {
    campo1: "Hospital Santa Helena", campo2: "15/01/2027",
    campo3: "Kit de EPI e papelaria para o almoxarifado.",
  }, { status: "Enviado", amount: 9400, dueDate: dateOnly(60), days: 9 }),
  sysRecord(21, "budget", "Orçamento #223 — Farmácias Vida", {
    campo1: "Farmácias Vida", campo2: "20/12/2026",
    campo3: "Revisão de preços da linha de cafés.",
  }, { status: "Aprovado", amount: 3200, dueDate: dateOnly(-5), days: 25 }),

  // Licitações (Órgão, Número, Valor)
  sysRecord(22, "tender", "Pregão Eletrônico 032/2026", {
    campo1: "Prefeitura de Goiânia", campo2: "032/2026", campo3: "R$ 148.000,00",
  }, { status: "Em andamento", amount: 148000, dueDate: dateOnly(18), days: 30 }),
  sysRecord(23, "tender", "Concorrência 009/2026 — SES/GO", {
    campo1: "Secretaria de Estado da Saúde", campo2: "009/2026", campo3: "R$ 320.000,00",
  }, { status: "Publicado", amount: 320000, dueDate: dateOnly(40), days: 22 }),
  sysRecord(24, "tender", "Dispensa 118/2026 — UFG", {
    campo1: "Universidade Federal de Goiás", campo2: "118/2026", campo3: "R$ 27.500,00",
  }, { status: "Encerrado", amount: 27500, dueDate: dateOnly(-20), days: 65 }),

  // Finanças — contas a pagar (Fornecedor, Descrição)
  sysRecord(25, "payable", "Aluguel do depósito — dez/2026", {
    campo1: "Imobiliária Centro Ltda", campo2: "Aluguel mensal do Depósito Central",
  }, { status: "Pendente", amount: 4800, dueDate: dateOnly(5), days: 8 }),
  sysRecord(26, "payable", "Nota 4821 — Distribuidora Aurora", {
    campo1: "Distribuidora Aurora Ltda", campo2: "Reposição de café e bebidas",
  }, { status: "Pendente", amount: 6120.45, dueDate: dateOnly(-3), days: 20 }),
  sysRecord(27, "payable", "Energia elétrica — nov/2026", {
    campo1: "CELG Distribuição", campo2: "Consumo de energia do depósito",
  }, { status: "Pago", amount: 1240.8, dueDate: dateOnly(-15), days: 38 }),

  // Finanças — contas a receber (Cliente, Descrição)
  sysRecord(28, "receivable", "Fatura #1042 — Escola Estrela do Cerrado", {
    campo1: "Escola Estrela do Cerrado", campo2: "Pedido de material escolar",
  }, { status: "Recebido", amount: 1480, dueDate: dateOnly(-8), days: 20 }),
  sysRecord(29, "receivable", "Fatura #1043 — Clínica Saúde+", {
    campo1: "Clínica Saúde+", campo2: "Fornecimento de EPIs",
  }, { status: "Pendente", amount: 890.5, dueDate: dateOnly(4), days: 6 }),
  sysRecord(30, "receivable", "Fatura #1039 — Escritório Prime Contabilidade", {
    campo1: "Escritório Prime Contabilidade", campo2: "Papelaria e informática",
  }, { status: "Atrasado", amount: 2315, dueDate: dateOnly(-12), days: 35 }),

  // Finanças — controle bancário (Banco, Agência/Conta)
  sysRecord(31, "bank", "Conta corrente principal", {
    campo1: "Banco do Brasil", campo2: "Ag. 1234-5 / Conta 56.789-0",
  }, { status: "Ativa", amount: 24500.75, days: 200 }),
  sysRecord(32, "bank", "Conta de recebimentos", {
    campo1: "Itaú Unibanco", campo2: "Ag. 9876 / Conta 12.345-6",
  }, { status: "Ativa", amount: 12870.4, days: 150 }),
  sysRecord(33, "bank", "Aplicação automática CDB", {
    campo1: "Caixa Econômica Federal", campo2: "Ag. 2345 / Conta 008.912-3",
  }, { status: "Ativa", amount: 60000, days: 90 }),

  // Finanças — devoluções (Cliente, Motivo)
  sysRecord(34, "return", "Devolução — Água Mineral 500ml", {
    campo1: "Clínica Saúde+", campo2: "Rótulo danificado na entrega",
  }, { status: "Concluído", amount: 63.6, days: 14 }),
  sysRecord(35, "return", "Devolução — Caneta Esferográfica Azul", {
    campo1: "Escola Estrela do Cerrado", campo2: "Cor diferente da solicitada",
  }, { status: "Em análise", amount: 25, days: 7 }),
  sysRecord(36, "return", "Devolução — Luvas de Látex M", {
    campo1: "Hospital Santa Helena", campo2: "Caixa lacrada, não utilizada",
  }, { status: "Concluído", amount: 42, days: 30 }),

  // Finanças — crédito/débito (Cliente, Descrição)
  sysRecord(37, "credit", "Crédito — Escola Estrela do Cerrado", {
    campo1: "Escola Estrela do Cerrado", campo2: "Crédito por devolução de mercadoria",
  }, { status: "Ativo", amount: 320.5, days: 12 }),
  sysRecord(38, "credit", "Débito — Escritório Prime Contabilidade", {
    campo1: "Escritório Prime Contabilidade", campo2: "Fatura vencida em 09/12",
  }, { status: "Pendente", amount: 2315, dueDate: dateOnly(-9), days: 30 }),
  sysRecord(39, "credit", "Crédito — Clínica Saúde+", {
    campo1: "Clínica Saúde+", campo2: "Bonificação por campanha de EPIs",
  }, { status: "Ativo", amount: 150, days: 5 }),

  // Sistema — parâmetros (Chave, Valor)
  sysRecord(40, "setting", "Numeração de pedidos", {
    campo1: "pedido.sequencia", campo2: "1044",
  }, { status: "Ativo", days: 120 }),
  sysRecord(41, "setting", "Numeração de notas fiscais", {
    campo1: "nf.sequencia", campo2: "4821",
  }, { status: "Ativo", days: 120 }),
  sysRecord(42, "setting", "Alerta de estoque baixo", {
    campo1: "estoque.alerta.quantidade", campo2: "10",
  }, { status: "Ativo", days: 100 }),

  // Sistema — feriados (Descrição)
  sysRecord(43, "holiday", "Natal — 25/12/2026", {
    campo1: "Fechamento da empresa para o feriado de Natal",
  }, { status: "Feriado", dueDate: dateOnly(4), days: 60 }),
  sysRecord(44, "holiday", "Ano Novo — 01/01/2027", {
    campo1: "Fechamento da empresa para o Ano Novo",
  }, { status: "Feriado", dueDate: dateOnly(11), days: 60 }),
  sysRecord(45, "holiday", "Carnaval — 09/02/2027", {
    campo1: "Fechamento da empresa para o Carnaval",
  }, { status: "Feriado", dueDate: dateOnly(50), days: 55 }),

  // Fisco — CFOP (Código, Descrição)
  sysRecord(46, "cfop", "CFOP 5403", {
    campo1: "5403", campo2: "Venda de mercadoria adquirida ou recebida de terceiros",
  }, { status: "Ativo", days: 210 }),
  sysRecord(47, "cfop", "CFOP 1403", {
    campo1: "1403", campo2: "Compra de mercadoria para revenda",
  }, { status: "Ativo", days: 210 }),
  sysRecord(48, "cfop", "CFOP 5600", {
    campo1: "5600", campo2: "Venda de mercadoria recebida em transferência",
  }, { status: "Ativo", days: 190 }),

  // Fisco — livros fiscais (Período, Descrição)
  sysRecord(49, "fiscal-book", "Livro Registro de Entradas — 12/2026", {
    campo1: "Dez/2026", campo2: "Notas fiscais de entrada conferidas e escrituradas",
  }, { status: "Em aberto", dueDate: dateOnly(10), days: 15 }),
  sysRecord(50, "fiscal-book", "Livro Registro de Saídas — 11/2026", {
    campo1: "Nov/2026", campo2: "Notas fiscais de saída conferidas e escrituradas",
  }, { status: "Encerrado", dueDate: dateOnly(-20), days: 45 }),
  sysRecord(51, "fiscal-book", "Livro Registro de Inventário — 2026", {
    campo1: "Ano 2026", campo2: "Inventário anual de estoque do Depósito Central",
  }, { status: "Em aberto", dueDate: dateOnly(25), days: 20 }),

  // Estatísticas — vendas (Período, Meta)
  sysRecord(52, "stat-sales", "Vendas de novembro/2026", {
    campo1: "Nov/2026", campo2: "Meta R$ 95.000,00",
  }, { status: "Atingida", amount: 95000, dueDate: dateOnly(-20), days: 40 }),
  sysRecord(53, "stat-sales", "Vendas de dezembro/2026", {
    campo1: "Dez/2026", campo2: "Meta R$ 120.000,00",
  }, { status: "Em andamento", amount: 120000, dueDate: dateOnly(10), days: 10 }),
  sysRecord(54, "stat-sales", "Vendas de janeiro/2027", {
    campo1: "Jan/2027", campo2: "Meta R$ 110.000,00",
  }, { status: "Planejado", amount: 110000, dueDate: dateOnly(40), days: 4 }),

  // Estatísticas — compras (Período, Meta)
  sysRecord(55, "stat-purchases", "Compras de novembro/2026", {
    campo1: "Nov/2026", campo2: "Meta R$ 60.000,00",
  }, { status: "Atingida", amount: 60000, dueDate: dateOnly(-20), days: 40 }),
  sysRecord(56, "stat-purchases", "Compras de dezembro/2026", {
    campo1: "Dez/2026", campo2: "Meta R$ 75.000,00",
  }, { status: "Em andamento", amount: 75000, dueDate: dateOnly(10), days: 10 }),
  sysRecord(57, "stat-purchases", "Compras de janeiro/2027", {
    campo1: "Jan/2027", campo2: "Meta R$ 68.000,00",
  }, { status: "Planejado", amount: 68000, dueDate: dateOnly(40), days: 4 }),

  // Estatísticas — comparativo (Período A, Período B)
  sysRecord(58, "stat-compare", "Comparativo nov/2026 x out/2026", {
    campo1: "Nov/2026", campo2: "Out/2026",
  }, { status: "Concluído", amount: 12500, dueDate: dateOnly(-15), days: 35 }),
  sysRecord(59, "stat-compare", "Comparativo 1º sem/2026 x 1º sem/2025", {
    campo1: "1º sem/2026", campo2: "1º sem/2025",
  }, { status: "Concluído", amount: 84000, days: 25 }),
  sysRecord(60, "stat-compare", "Comparativo dez/2026 x dez/2025", {
    campo1: "Dez/2026", campo2: "Dez/2025",
  }, { status: "Em andamento", amount: 18000, dueDate: dateOnly(10), days: 8 }),

  // Estatísticas — crescimento (Período, Meta)
  sysRecord(61, "stat-growth", "Crescimento anual 2026", {
    campo1: "2026", campo2: "Meta de crescimento 18%",
  }, { status: "Em andamento", amount: 18, dueDate: dateOnly(20), days: 15 }),
  sysRecord(62, "stat-growth", "Crescimento 4º trimestre/2026", {
    campo1: "Out/2026 a Dez/2026", campo2: "Meta de crescimento 12%",
  }, { status: "Em andamento", amount: 12, dueDate: dateOnly(10), days: 12 }),
  sysRecord(63, "stat-growth", "Crescimento projetado 2027", {
    campo1: "2027", campo2: "Meta de crescimento 25%",
  }, { status: "Planejado", amount: 25, dueDate: dateOnly(80), days: 5 }),

  // Lembretes (Observações)
  sysRecord(64, "reminder", "Renegociar contrato de aluguel", {
    campo1: "Ligar para a imobiliária antes do vencimento do aluguel.",
  }, { status: "Pendente", dueDate: dateOnly(3), days: 4 }),
  sysRecord(65, "reminder", "Revisar tabela de preços de papelaria", {
    campo1: "Atualizar a tabela antes do pregão 032/2026.",
  }, { status: "Pendente", dueDate: dateOnly(7), days: 6 }),
  sysRecord(66, "reminder", "Agendar inventário do depósito", {
    campo1: "Inventário geral no último dia útil do mês.",
  }, { status: "Agendado", dueDate: dateOnly(10), days: 9 }),
  // Licitações — cadastro (Órgão, Modalidade, Responsável)
  sysRecord(67, "tender-registry", "Prefeitura de Goiânia — pregão 045/2026", { campo1: "Prefeitura de Goiânia", campo2: "Pregão eletrônico", campo3: "João Vitor" }, { status: "Em andamento", dueDate: dateOnly(12), amount: 42000, days: 30 }),
  sysRecord(68, "tender-registry", "Hospital Santa Helena — concorrência 012/2026", { campo1: "Hospital Santa Helena", campo2: "Concorrência", campo3: "Maria Souza" }, { status: "Em andamento", dueDate: dateOnly(25), amount: 87500, days: 22 }),
  sysRecord(69, "tender-registry", "Secretaria de Educação — pregão 088/2026", { campo1: "Secretaria de Educação", campo2: "Pregão presencial", campo3: "João Vitor" }, { status: "Encerrado", dueDate: dateOnly(-15), amount: 31900, days: 60 }),

  // Editais (Órgão, Número do edital, Objeto)
  sysRecord(70, "edital", "Edital 045/2026 — material escolar", { campo1: "Prefeitura de Goiânia", campo2: "045/2026", campo3: "Papelaria e material escolar" }, { status: "Publicado", dueDate: dateOnly(9), days: 18 }),
  sysRecord(71, "edital", "Edital 012/2026 — EPIs", { campo1: "Hospital Santa Helena", campo2: "012/2026", campo3: "Equipamentos de proteção individual" }, { status: "Publicado", dueDate: dateOnly(18), days: 14 }),
  sysRecord(72, "edital", "Edital 088/2026 — papelaria", { campo1: "Secretaria de Educação", campo2: "088/2026", campo3: "Papelaria e impressos" }, { status: "Encerrado", dueDate: dateOnly(-10), days: 45 }),

  // Empenhos (Órgão, Número do empenho, Descrição)
  sysRecord(73, "empenho", "Empenho 2026/0001", { campo1: "Prefeitura de Goiânia", campo2: "2026/0001", campo3: "Material escolar" }, { status: "Empenhado", amount: 14800, dueDate: dateOnly(30), days: 20 }),
  sysRecord(74, "empenho", "Empenho 2026/0002", { campo1: "Hospital Santa Helena", campo2: "2026/0002", campo3: "EPIs e limpeza" }, { status: "Empenhado", amount: 22400, dueDate: dateOnly(35), days: 16 }),
  sysRecord(75, "empenho", "Empenho 2026/0003", { campo1: "Secretaria de Educação", campo2: "2026/0003", campo3: "Papelaria" }, { status: "Liquidado", amount: 9200, dueDate: dateOnly(-6), days: 40 }),

  // Pré-pedidos (Órgão, Solicitante, Itens previstos)
  sysRecord(76, "prepedido", "Pré-pedido — Escola Estrela do Cerrado", { campo1: "Escola Estrela do Cerrado", campo2: "Secretaria de compras", campo3: "Papel A4, canetas e cadernos" }, { status: "Pendente", dueDate: dateOnly(5), days: 7 }),
  sysRecord(77, "prepedido", "Pré-pedido — Clínica Saúde+", { campo1: "Clínica Saúde+", campo2: "Dra. Helena", campo3: "Luvas, álcool e papel toalha" }, { status: "Aprovado", dueDate: dateOnly(11), days: 9 }),
  sysRecord(78, "prepedido", "Pré-pedido — Hospital Santa Helena", { campo1: "Hospital Santa Helena", campo2: "Setor de suprimentos", campo3: "EPIs e detergente" }, { status: "Pendente", dueDate: dateOnly(-3), days: 12 }),

  // Grupos de produtos (Código do grupo, Descrição, Itens do grupo)
  sysRecord(79, "product-group", "GR-01 — Papelaria", { campo1: "GR-01", campo2: "Papelaria e impressos", campo3: "Papel A4, caneta, bloco, grampeador" }, { status: "Ativo", days: 90 }),
  sysRecord(80, "product-group", "GR-02 — Limpeza", { campo1: "GR-02", campo2: "Produtos de limpeza", campo3: "Detergente, álcool 70%, papel toalha" }, { status: "Ativo", days: 85 }),
  sysRecord(81, "product-group", "GR-03 — EPI", { campo1: "GR-03", campo2: "Equipamentos de proteção", campo3: "Luvas de látex, máscaras" }, { status: "Ativo", days: 80 }),

  // Numerações (Documento, Série, Próximo número)
  sysRecord(82, "numbering", "Nota fiscal de saída", { campo1: "Nota fiscal", campo2: "Série 1", campo3: "4822" }, { status: "Ativo", days: 120 }),
  sysRecord(83, "numbering", "Pedido de venda", { campo1: "Pedido", campo2: "Série única", campo3: "1043" }, { status: "Ativo", days: 110 }),
  sysRecord(84, "numbering", "Orçamento", { campo1: "Orçamento", campo2: "Série única", campo3: "087" }, { status: "Ativo", days: 100 }),

  // Parâmetros (Chave, Valor, Descrição)
  sysRecord(85, "parameter", "Alerta de estoque baixo", { campo1: "alerta_estoque_baixo", campo2: "true", campo3: "Envia aviso quando o saldo fica abaixo do mínimo." }, { status: "Ativo", days: 150 }),
  sysRecord(86, "parameter", "Dias para vencimento", { campo1: "dias_aviso_vencimento", campo2: "30", campo3: "Antecipação usada na seção Próximo do vencimento." }, { status: "Ativo", days: 140 }),
  sysRecord(87, "parameter", "Unidade padrão", { campo1: "unidade_padrao", campo2: "un", campo3: "Unidade sugerida ao cadastrar um produto." }, { status: "Ativo", days: 130 }),

  // Parâmetros NF (Chave, Valor, Descrição)
  sysRecord(88, "nf-parameter", "CFOP padrão de saída", { campo1: "cfop_saida", campo2: "5403", campo3: "Venda de mercadoria adquirida de terceiros." }, { status: "Ativo", days: 120 }),
  sysRecord(89, "nf-parameter", "Série da nota fiscal", { campo1: "serie_nf", campo2: "1", campo3: "Série usada nas notas de saída." }, { status: "Ativo", days: 115 }),
  sysRecord(90, "nf-parameter", "Natureza da operação", { campo1: "natureza_operacao", campo2: "Venda de mercadoria", campo3: "Texto padrão no campo de natureza." }, { status: "Ativo", days: 110 }),
];

// Notas fiscais de exemplo, vinculadas a entradas reais do histórico.
type InvoiceSeed = {
  id: string;
  supplierName: string;
  supplierCnpj: string;
  number: string;
  productIndexes: number[];
  ncms: string[];
};

const invoiceDefs: InvoiceSeed[] = [
  {
    id: id("e0000000", 1),
    supplierName: "Distribuidora Aurora Ltda",
    supplierCnpj: "45.678.912/0001-33",
    number: "4821",
    productIndexes: [0, 1, 4],
    ncms: ["0901.21.00", "2201.10.00", "3402.20.00"],
  },
  {
    id: id("e0000000", 2),
    supplierName: "Papel & Cia Comércio",
    supplierCnpj: "12.345.678/0001-90",
    number: "1180",
    productIndexes: [2, 3, 6],
    ncms: ["4802.56.10", "9608.10.00", "4818.10.00"],
  },
];

const invoices: Invoice[] = [];
const invoiceItems: InvoiceItem[] = [];
let invoiceItemCounter = 1;

for (const def of invoiceDefs) {
  const linked: Movement[] = [];
  const items: InvoiceItem[] = [];

  for (const [i, productIndex] of def.productIndexes.entries()) {
    const product = products[productIndex];
    const entry = movements.find(
      (m) => m.productId === product.id && m.type === "entrada" && !m.invoiceId,
    );
    if (!entry) continue;

    entry.invoiceId = def.id;
    entry.invoiceNumber = def.number;
    entry.reason = "Entrada por nota fiscal";
    entry.unitCost = product.cost;
    linked.push(entry);

    items.push({
      id: id("f0000000", invoiceItemCounter++),
      invoiceId: def.id,
      productId: product.id,
      description: product.name,
      barcode: product.barcode,
      ncm: def.ncms[i] ?? null,
      quantity: entry.quantity,
      unit: product.unit.toUpperCase(),
      unitPrice: product.cost,
      total: Number((product.cost * entry.quantity).toFixed(2)),
    });
  }

  if (!items.length) continue;

  const latest = new Date(
    Math.max(...linked.map((m) => new Date(m.createdAt).getTime())),
  );
  const total = items.reduce((sum, item) => sum + item.total, 0);

  invoices.push({
    id: def.id,
    companyId: COMPANY_ID,
    supplierName: def.supplierName,
    supplierCnpj: def.supplierCnpj,
    number: def.number,
    issueDate: latest.toISOString().slice(0, 10),
    total: Number(total.toFixed(2)),
    fileUrl: null,
    filePath: null,
    status: "confirmed",
    createdBy: ADMIN_ID,
    createdAt: iso(latest),
    itemsCount: items.length,
  });
  invoiceItems.push(...items);
}

movements.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

const settings: CompanySettings = {
  companyId: COMPANY_ID,
  lowStockEmail: true,
  lowStockWhatsapp: false,
  whatsappNumber: "",
  alertEmail: DEMO_ADMIN_EMAIL,
  defaultWarehouseId: warehouses[0].id,
};

const invites: Invite[] = [
  {
    id: id("90000000", 1),
    companyId: COMPANY_ID,
    email: "pedro@casaverde.com.br",
    role: "operador",
    token: "convite-pedro-demo-2026",
    status: "pending",
    createdAt: iso(daysAgo(3)),
    expiresAt: iso(daysAgo(-4)),
  },
];

export function createSeedDatabase(): DemoDb {
  return structuredClone({
    version: DEMO_VERSION,
    company: {
      id: COMPANY_ID,
      name: "Casa Verde Suprimentos",
      cnpj: "24.681.357/0001-42",
      createdAt: iso(daysAgo(240)),
    },
    profiles,
    memberships,
    categories,
    warehouses,
    products,
    movements,
    customers,
    debts,
    systemRecords,
    invoices,
    invoiceItems,
    settings,
    invites,
  });
}

export const DEMO_COMPANY_ID = COMPANY_ID;
export const DEMO_ADMIN_ID = ADMIN_ID;