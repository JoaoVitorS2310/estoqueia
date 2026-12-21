export type Role = "admin" | "operador";

export type MovementType =
  | "entrada"
  | "saida"
  | "ajuste"
  | "perda"
  | "devolucao";

export type ProductUnit = "un" | "cx" | "kg" | "g" | "l" | "ml" | "m" | "pct";

export type Company = {
  id: string;
  name: string;
  cnpj: string | null;
  createdAt: string;
};

export type Profile = {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  createdAt: string;
};

export type Membership = {
  id: string;
  companyId: string;
  userId: string;
  role: Role;
  status: "active" | "invited" | "suspended";
  createdAt: string;
  profile?: Profile | null;
};

export type Category = {
  id: string;
  companyId: string;
  name: string;
  color: string;
};

export type Warehouse = {
  id: string;
  companyId: string;
  name: string;
  city: string | null;
  isDefault: boolean;
};

export type ProductImage = {
  id: string;
  productId: string;
  url: string;
  isPrimary: boolean;
};

export type Product = {
  id: string;
  companyId: string;
  name: string;
  description: string;
  sku: string;
  barcode: string | null;
  categoryId: string | null;
  unit: ProductUnit;
  cost: number;
  price: number;
  stock: number;
  minStock: number;
  expiryDate: string | null;
  imageUrl: string | null;
  gallery: string[];
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

export type Movement = {
  id: string;
  companyId: string;
  productId: string;
  productName: string;
  warehouseId: string | null;
  warehouseName: string | null;
  type: MovementType;
  quantity: number;
  previousStock: number;
  newStock: number;
  unitCost: number | null;
  reason: string | null;
  invoiceId: string | null;
  invoiceNumber: string | null;
  customerId?: string | null;
  customerName?: string | null;
  userId: string;
  userName: string;
  createdAt: string;
};

export type InvoiceStatus = "processing" | "confirmed" | "error";

export type Invoice = {
  id: string;
  companyId: string;
  supplierName: string;
  supplierCnpj: string | null;
  number: string;
  issueDate: string | null;
  total: number;
  fileUrl: string | null;
  filePath: string | null;
  fileUrls?: string[];
  filePaths?: string[];
  status: InvoiceStatus;
  createdBy: string;
  createdAt: string;
  itemsCount?: number;
};

export type InvoiceItem = {
  id: string;
  invoiceId: string;
  productId: string | null;
  description: string;
  barcode: string | null;
  ncm: string | null;
  quantity: number;
  unit: string;
  unitPrice: number;
  total: number;
  createdAt?: string;
};

export type CompanySettings = {
  companyId: string;
  lowStockEmail: boolean;
  lowStockWhatsapp: boolean;
  whatsappNumber: string;
  alertEmail: string;
  defaultWarehouseId: string | null;
};

export type Invite = {
  id: string;
  companyId: string;
  email: string;
  role: Role;
  token: string;
  status: "pending" | "accepted" | "revoked" | "expired";
  createdAt: string;
  expiresAt: string;
};

export type CurrentUser = {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  role: Role;
  companyId: string;
  companyName: string;
  demo: boolean;
};

export type AppSettingsInput = Partial<
  Omit<CompanySettings, "companyId">
>;

export type ProductInput = {
  name: string;
  description?: string;
  sku: string;
  barcode?: string | null;
  categoryId?: string | null;
  unit: ProductUnit;
  cost: number;
  price: number;
  stock?: number;
  minStock: number;
  expiryDate?: string | null;
  imageUrl?: string | null;
  gallery?: string[];
};

export type SystemRecord = {
  id: string;
  companyId: string;
  kind: string;
  title: string;
  data: Record<string, string | number | boolean | null>;
  status: string | null;
  dueDate: string | null;
  amount: number | null;
  createdAt: string;
};

export type SystemRecordInput = {
  kind: string;
  title: string;
  data?: Record<string, string | number | boolean | null>;
  status?: string | null;
  dueDate?: string | null;
  amount?: number | null;
};

export type MovementInput = {
  productId: string;
  type: MovementType;
  /** Para ajuste, informe a quantidade contada (saldo final). */
  quantity: number;
  reason?: string;
  warehouseId?: string | null;
  unitCost?: number | null;
  invoiceId?: string | null;
  customerId?: string | null;
};

export type Customer = {
  id: string;
  companyId: string;
  name: string;
  document: string | null;
  phone: string | null;
  email: string | null;
  notes: string | null;
  createdAt: string;
};

export type CustomerInput = {
  name: string;
  document?: string | null;
  phone?: string | null;
  email?: string | null;
  notes?: string | null;
};

export type InvoiceReviewItem = {
  description: string;
  barcode: string | null;
  ncm: string | null;
  quantity: number;
  unit: string;
  unitPrice: number;
  total: number;
  productId: string | null;
  createNew: boolean;
  categoryId?: string | null;
  minStock?: number;
  price?: number;
  cost?: number;
  expiryDate?: string | null;
  imageUrl?: string | null;
};

export type InvoiceReview = {
  supplierName: string;
  supplierCnpj: string | null;
  number: string;
  issueDate: string | null;
  total: number;
  warehouseId: string | null;
  file: File | null;
  files?: File[];
  existingFileUrl?: string | null;
  items: InvoiceReviewItem[];
};

export type InvoiceExtraction = {
  supplier: { name: string; cnpj: string | null };
  invoice: {
    number: string;
    issueDate: string | null;
    total: number;
  };
  items: Array<{
    description: string;
    barcode: string | null;
    ncm: string | null;
    expiryDate?: string | null;
    quantity: number;
    unit: string;
    unitPrice: number;
    total: number;
  }>;
  confidence?: "alta" | "media" | "baixa";
  warnings?: string[];
};

export type ImportField =
  | "name"
  | "sku"
  | "barcode"
  | "quantity"
  | "cost"
  | "price"
  | "category"
  | "expiry"
  | "unit"
  | "minStock";

export type ImportRow = {
  index: number;
  values: Partial<Record<ImportField, string>>;
  raw: Record<string, unknown>;
};

export type ImportValidation = {
  index: number;
  data: {
    name: string;
    sku: string;
    barcode: string | null;
    quantity: number;
    cost: number;
    price: number;
    category: string | null;
    expiry: string | null;
    unit: string;
    minStock: number;
  };
  errors: string[];
  warnings: string[];
  duplicateKey: string | null;
  duplicateOf: "existing" | "file" | null;
};

export type DuplicateStrategy = "update" | "sum" | "ignore";

export type ImportCommitResult = {
  imported: number;
  updated: number;
  ignored: number;
  errors: Array<{ row: number; message: string }>;
};

export type DashboardMetrics = {
  totalItems: number;
  totalValue: number;
  lowStockCount: number;
  expiringCount: number;
  totalProducts: number;
  entries: number;
  exits: number;
};

export type DebtStatus = "open" | "paid";

export type CustomerDebt = {
  id: string;
  companyId: string;
  customerId: string | null;
  customerName: string;
  description: string | null;
  amount: number;
  dueDate: string | null;
  paidAt: string | null;
  status: DebtStatus;
  notes: string | null;
  createdAt: string;
};

export type CustomerDebtInput = {
  customerId?: string | null;
  customerName: string;
  description?: string | null;
  amount: number;
  dueDate?: string | null;
  notes?: string | null;
};

export type DebtExtraction = {
  debts: Array<{
    customerName: string;
    amount: number;
    dueDate: string | null;
    description: string | null;
    phone: string | null;
    document: string | null;
  }>;
  warnings?: string[];
};
