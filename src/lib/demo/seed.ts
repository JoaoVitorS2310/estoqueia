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

export const DEMO_VERSION = 4;
export const DEMO_STORAGE_KEY = "estoqueia.demo.db.v4";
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
    customers: [],
    debts: [],
    systemRecords: [],
    invoices,
    invoiceItems,
    settings,
    invites,
  });
}

export const DEMO_COMPANY_ID = COMPANY_ID;
export const DEMO_ADMIN_ID = ADMIN_ID;
