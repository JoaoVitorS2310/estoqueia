import type {
  Category,
  Company,
  CompanySettings,
  CurrentUser,
  Customer,
  CustomerDebt,
  CustomerDebtInput,
  CustomerInput,
  DuplicateStrategy,
  SystemRecord,
  SystemRecordInput,
  ImportCommitResult,
  Invite,
  Invoice,
  InvoiceItem,
  InvoiceReview,
  Membership,
  Movement,
  MovementInput,
  Product,
  ProductInput,
  Role,
  Warehouse,
} from "@/lib/types";

export type LoadResult = {
  user: CurrentUser;
  company: Company;
  membership: Membership;
  products: Product[];
  categories: Category[];
  warehouses: Warehouse[];
  movements: Movement[];
  customers: Customer[];
  debts: CustomerDebt[];
  systemRecords: SystemRecord[];
  invoices: Invoice[];
  invoiceItems: InvoiceItem[];
  members: Membership[];
  invites: Invite[];
  settings: CompanySettings;
};

export type ImportCommitItem = {
  name: string;
  sku: string | null;
  barcode: string | null;
  quantity: number;
  cost: number;
  price: number;
  category: string | null;
  expiry: string | null;
  unit: string;
  minStock: number;
  duplicate: boolean;
};

export type ImportSourceMode = "file" | "sheets" | "api";

export class NoCompanyError extends Error {
  constructor() {
    super("Sua conta ainda não está vinculada a uma empresa.");
    this.name = "NoCompanyError";
  }
}

export interface DataClient {
  mode: "demo" | "supabase";
  load(): Promise<LoadResult>;
  createProduct(input: ProductInput): Promise<Product>;
  updateProduct(id: string, input: ProductInput): Promise<void>;
  deleteProduct(id: string): Promise<void>;
  createCategory(name: string): Promise<Category>;
  createWarehouse(input: { name: string; city?: string | null }): Promise<Warehouse>;
  updateWarehouse(id: string, input: { name: string; city?: string | null }): Promise<void>;
  deleteWarehouse(id: string): Promise<void>;
  createMovement(input: MovementInput): Promise<void>;
  listCustomers(): Promise<Customer[]>;
  createCustomer(input: CustomerInput): Promise<Customer>;
  updateCustomer(id: string, input: CustomerInput): Promise<void>;
  deleteCustomer(id: string): Promise<void>;
  importCustomers(items: CustomerInput[]): Promise<{ created: number; skipped: number }>;
  createDebt(input: CustomerDebtInput): Promise<CustomerDebt>;
  updateDebt(id: string, input: Partial<CustomerDebtInput> & { status?: "open" | "paid" }): Promise<void>;
  markDebtPaid(id: string, paid: boolean): Promise<void>;
  deleteDebt(id: string): Promise<void>;
  importDebts(items: CustomerDebtInput[]): Promise<{ created: number; skipped: number }>;
  listSystemRecords(kind?: string): Promise<SystemRecord[]>;
  saveSystemRecord(input: SystemRecordInput & { id?: string }): Promise<SystemRecord>;
  deleteSystemRecord(id: string): Promise<void>;
  commitInvoice(review: InvoiceReview): Promise<{
    invoiceId: string;
    created: number;
    updated: number;
  }>;
  importProducts(
    items: ImportCommitItem[],
    strategy: DuplicateStrategy,
  ): Promise<ImportCommitResult>;
  updateSettings(input: Partial<Omit<CompanySettings, "companyId">>): Promise<void>;
  inviteMember(email: string, role: Role): Promise<{ invite: Invite; emailSent: boolean }>;
  revokeInvite(id: string): Promise<void>;
  updateMemberRole(membershipId: string, role: Role): Promise<void>;
  removeMember(membershipId: string): Promise<void>;
  uploadProductImage(file: File, productId: string): Promise<string>;
  uploadProductGalleryImage(file: File, productId: string): Promise<string>;
  uploadInvoiceFile(file: File, invoiceId: string): Promise<{ url: string | null; path: string | null }>;
  exportData(): Promise<Record<string, unknown>>;
  deleteAccount(): Promise<void>;
}
