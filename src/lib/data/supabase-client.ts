import type {
  Category,
  CompanySettings,
  Customer,
  CustomerDebtInput,
  CustomerInput,
  DuplicateStrategy,
  ImportCommitResult,
  Invite,
  Invoice,
  InvoiceItem,
  InvoiceReview,
  Membership,
  Movement,
  Product,
  ProductInput,
  Profile,
  Role,
  SystemRecord,
  SystemRecordInput,
  Warehouse,
} from "@/lib/types";
import type { DataClient, ImportCommitItem, LoadResult } from "@/lib/data/client";
import { NoCompanyError } from "@/lib/data/client";
import { getSupabaseBrowser } from "@/lib/supabase/browser";
import { CATEGORY_COLORS } from "@/lib/constants";
import { fileToPreviewDataUrl } from "@/lib/files";

type Row = Record<string, any>;

function sb() {
  const client = getSupabaseBrowser();
  if (!client) throw new Error("Supabase não configurado. Consulte o README.");
  return client;
}

function friendlyDbError(error: unknown): never {
  const message =
    typeof error === "object" && error && "message" in error
      ? String((error as { message: unknown }).message)
      : "Não foi possível concluir a operação.";

  if (message.includes("products_company_sku")) {
    throw new Error("Já existe um produto com este SKU. Use outro código.");
  }
  if (message.includes("products_company_barcode")) {
    throw new Error("Já existe um produto com este código de barras.");
  }
  if (message.includes("categories_company_name")) {
    throw new Error("Já existe uma categoria com este nome.");
  }
  if (message.includes("warehouses_company_name")) {
    throw new Error("Já existe um depósito com este nome.");
  }
  if (message.includes("invites_pending_email")) {
    throw new Error("Já existe um convite pendente para este e-mail.");
  }
  if (message.includes("warehouses_one_default")) {
    throw new Error("Já existe um depósito principal configurado.");
  }
  if (message.includes("duplicate key")) {
    throw new Error("Este registro já existe. Confira os dados e tente novamente.");
  }
  throw new Error(message);
}

function mapProduct(row: Row, gallery: string[] = []): Product {
  return {
    id: String(row.id),
    companyId: String(row.company_id),
    name: String(row.name),
    description: String(row.description ?? ""),
    sku: String(row.sku),
    barcode: row.barcode ? String(row.barcode) : null,
    categoryId: row.category_id ? String(row.category_id) : null,
    unit: row.unit ?? "un",
    cost: Number(row.cost ?? 0),
    price: Number(row.price ?? 0),
    stock: Number(row.stock ?? 0),
    minStock: Number(row.min_stock ?? 0),
    expiryDate: row.expiry_date ? String(row.expiry_date) : null,
    imageUrl: row.image_url ? String(row.image_url) : null,
    gallery,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at ?? row.created_at),
    deletedAt: row.deleted_at ? String(row.deleted_at) : null,
  };
}

function mapProfile(row: Row): Profile {
  return {
    id: String(row.id),
    fullName: String(row.full_name ?? row.email ?? "Usuário"),
    email: String(row.email ?? ""),
    phone: row.phone ? String(row.phone) : null,
    avatarUrl: row.avatar_url ? String(row.avatar_url) : null,
    createdAt: String(row.created_at),
  };
}

function mapSystemRecord(row: Row): SystemRecord {
  return {
    id: String(row.id),
    companyId: String(row.company_id),
    kind: String(row.kind),
    title: String(row.title),
    data: (row.data ?? {}) as Record<string, string | number | boolean | null>,
    status: row.status ? String(row.status) : null,
    dueDate: row.due_date ? String(row.due_date).slice(0, 10) : null,
    amount: row.amount !== null && row.amount !== undefined ? Number(row.amount) : null,
    createdAt: String(row.created_at),
  };
}

function mapMovement(row: Row): Movement {
  const product = row.products as Row | null;
  const user = row.users as Row | null;
  const invoice = row.invoices as Row | null;
  const warehouse = row.warehouses as Row | null;
  return {
    id: String(row.id),
    companyId: String(row.company_id),
    productId: String(row.product_id),
    productName: String(product?.name ?? "Produto removido"),
    warehouseId: row.warehouse_id ? String(row.warehouse_id) : null,
    warehouseName: warehouse?.name ? String(warehouse.name) : null,
    type: row.type,
    quantity: Number(row.quantity),
    previousStock: Number(row.previous_stock),
    newStock: Number(row.new_stock),
    unitCost: row.unit_cost !== null ? Number(row.unit_cost) : null,
    reason: row.reason ? String(row.reason) : null,
    invoiceId: row.invoice_id ? String(row.invoice_id) : null,
    invoiceNumber: invoice?.number ? String(invoice.number) : null,
    customerId: row.customer_id ? String(row.customer_id) : null,
    customerName: (row.customers as Row | null)?.name ? String((row.customers as Row).name) : null,
    userId: row.user_id ? String(row.user_id) : "",
    userName: String(user?.full_name ?? "Usuário"),
    createdAt: String(row.created_at),
  };
}

function mapInvoice(row: Row, itemsCount: number, fileUrl: string | null, fileUrls: string[] = []): Invoice {
  return {
    id: String(row.id),
    companyId: String(row.company_id),
    supplierName: String(row.supplier_name ?? ""),
    supplierCnpj: row.supplier_cnpj ? String(row.supplier_cnpj) : null,
    number: String(row.number ?? ""),
    issueDate: row.issue_date ? String(row.issue_date) : null,
    total: Number(row.total ?? 0),
    fileUrl,
    fileUrls: fileUrls.length ? fileUrls : fileUrl ? [fileUrl] : [],
    filePath: row.file_path ? String(row.file_path) : null,
    filePaths: Array.isArray(row.file_paths) ? row.file_paths.map(String) : row.file_path ? [String(row.file_path)] : [],
    status: row.status ?? "confirmed",
    createdBy: String(row.created_by ?? ""),
    createdAt: String(row.created_at),
    itemsCount,
  };
}

function mapInvoiceItem(row: Row): InvoiceItem {
  return {
    id: String(row.id),
    invoiceId: String(row.invoice_id),
    productId: row.product_id ? String(row.product_id) : null,
    description: String(row.description),
    barcode: row.barcode ? String(row.barcode) : null,
    ncm: row.ncm ? String(row.ncm) : null,
    quantity: Number(row.quantity),
    unit: String(row.unit ?? "UN"),
    unitPrice: Number(row.unit_price ?? 0),
    total: Number(row.total ?? 0),
    createdAt: String(row.created_at),
  };
}

function mapInvite(row: Row): Invite {
  return {
    id: String(row.id),
    companyId: String(row.company_id),
    email: String(row.email),
    role: row.role,
    token: String(row.token),
    status: row.status,
    createdAt: String(row.created_at),
    expiresAt: String(row.expires_at),
  };
}

function mapWarehouse(row: Row): Warehouse {
  return {
    id: String(row.id),
    companyId: String(row.company_id),
    name: String(row.name),
    city: row.city ? String(row.city) : null,
    isDefault: Boolean(row.is_default),
  };
}

function mapCategory(row: Row): Category {
  return {
    id: String(row.id),
    companyId: String(row.company_id),
    name: String(row.name),
    color: String(row.color ?? "#0e7c66"),
  };
}

function extFor(file: File) {
  const fromName = file.name.split(".").pop()?.toLowerCase();
  if (fromName && /^[a-z0-9]{2,5}$/.test(fromName)) return fromName;
  if (file.type === "application/pdf") return "pdf";
  if (file.type === "image/png") return "png";
  if (file.type === "image/webp") return "webp";
  return "jpg";
}

export class SupabaseDataClient implements DataClient {
  mode = "supabase" as const;
  private companyId: string | null = null;
  private userId: string | null = null;
  private userName = "";
  private companyName = "";

  private requireContext() {
    if (!this.companyId || !this.userId) {
      throw new Error("Sessão ainda carregando. Tente novamente em instantes.");
    }
    return { companyId: this.companyId, userId: this.userId };
  }

  async load(): Promise<LoadResult> {
    const client = sb();
    const {
      data: { user },
      error: authError,
    } = await client.auth.getUser();
    if (authError || !user) throw new Error("Sessão expirada. Entre novamente.");

    const { data: membershipRow, error: membershipError } = await client
      .from("memberships")
      .select("*, companies(id, name, cnpj, created_at)")
      .eq("user_id", user.id)
      .eq("status", "active")
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (membershipError) friendlyDbError(membershipError);
    if (!membershipRow) throw new NoCompanyError();

    const company = membershipRow.companies as Row;
    const companyId = String(company.id);
    this.companyId = companyId;
    this.userId = user.id;
    this.companyName = String(company.name);

    const { data: profileRow } = await client
      .from("users")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    const profile: Profile = profileRow
      ? mapProfile(profileRow)
      : {
          id: user.id,
          fullName: String(user.user_metadata?.full_name ?? user.email ?? "Usuário"),
          email: user.email ?? "",
          phone: null,
          avatarUrl: null,
          createdAt: new Date().toISOString(),
        };

    this.userName = profile.fullName;

    const [
      membersRes,
      categoriesRes,
      warehousesRes,
      productsRes,
      imagesRes,
      movementsRes,
      invoicesRes,
      invoiceItemsRes,
      settingsRes,
      customersRes,
      invitesRes,
      systemRecordsRes,
    ] = await Promise.all([
      client.from("memberships").select("*").eq("company_id", companyId),
      client.from("categories").select("*").eq("company_id", companyId).order("name"),
      client.from("warehouses").select("*").eq("company_id", companyId).order("is_default", { ascending: false }),
      client
        .from("products")
        .select("*")
        .eq("company_id", companyId)
        .is("deleted_at", null)
        .order("name")
        .limit(5000),
      client.from("product_images").select("*").eq("company_id", companyId),
      client
        .from("stock_movements")
        .select("*, products(name), users(full_name), invoices(number), warehouses(name), customers(name)")
        .eq("company_id", companyId)
        .order("created_at", { ascending: false })
        .limit(800),
      client
        .from("invoices")
        .select("*")
        .eq("company_id", companyId)
        .order("created_at", { ascending: false })
        .limit(200),
      client
        .from("invoice_items")
        .select("*")
        .eq("company_id", companyId)
        .order("created_at", { ascending: false })
        .limit(3000),
      client.from("company_settings").select("*").eq("company_id", companyId).maybeSingle(),
      client
        .from("customers")
        .select("*")
        .eq("company_id", companyId)
        .order("name", { ascending: true }),
      client
        .from("invites")
        .select("*")
        .eq("company_id", companyId)
        .eq("status", "pending")
        .order("created_at", { ascending: false }),
      client.from("system_records").select("*").eq("company_id", companyId).order("created_at", { ascending: false }),
    ]);

    const firstError = [
      membersRes.error,
      categoriesRes.error,
      warehousesRes.error,
      productsRes.error,
      imagesRes.error,
      movementsRes.error,
      invoicesRes.error,
      invoiceItemsRes.error,
      settingsRes.error,
      customersRes.error,
      invitesRes.error,
      systemRecordsRes.error,
    ].find(Boolean);
    if (firstError) friendlyDbError(firstError);

    const profileIds = Array.from(
      new Set(((membersRes.data ?? []) as Row[]).map((row) => String(row.user_id))),
    );
    const { data: profilesData } = profileIds.length
      ? await client.from("users").select("*").in("id", profileIds)
      : { data: [] as Row[] };
    const profiles = new Map<string, Profile>(
      ((profilesData ?? []) as Row[]).map((row) => [String(row.id), mapProfile(row)]),
    );

    const imageMap = new Map<string, string[]>();
    for (const image of (imagesRes.data ?? []) as Row[]) {
      const productId = String(image.product_id);
      const list = imageMap.get(productId) ?? [];
      if (!list.includes(String(image.url))) list.push(String(image.url));
      imageMap.set(productId, list);
    }

    const products = ((productsRes.data ?? []) as Row[]).map((row) => {
      const gallery = imageMap.get(String(row.id)) ?? [];
      const imageUrl = row.image_url ? String(row.image_url) : null;
      return mapProduct(row, imageUrl && !gallery.includes(imageUrl) ? [imageUrl, ...gallery] : gallery);
    });

    const invoiceItems = ((invoiceItemsRes.data ?? []) as Row[]).map(mapInvoiceItem);
    const itemsByInvoice = new Map<string, number>();
    for (const item of invoiceItems) {
      itemsByInvoice.set(item.invoiceId, (itemsByInvoice.get(item.invoiceId) ?? 0) + 1);
    }

    const invoiceRows = (invoicesRes.data ?? []) as Row[];
    const filePaths = invoiceRows
      .flatMap((row) => {
        const paths = Array.isArray(row.file_paths)
          ? row.file_paths.map(String)
          : row.file_path
            ? [String(row.file_path)]
            : [];
        return paths;
      })
      .filter((path): path is string => Boolean(path));
    const signedMap = new Map<string, string>();
    if (filePaths.length) {
      const { data: signed } = await client.storage
        .from("invoice-files")
        .createSignedUrls(filePaths, 3600);
      (signed ?? []).forEach((item) => {
        if (item.path && item.signedUrl) signedMap.set(item.path, item.signedUrl);
      });
    }

    const invoices = invoiceRows.map((row) => {
      const paths = Array.isArray(row.file_paths)
        ? row.file_paths.map(String)
        : row.file_path
          ? [String(row.file_path)]
          : [];
      const urls = paths.map((path) => signedMap.get(path) ?? null).filter((url): url is string => Boolean(url));
      return mapInvoice(
        row,
        itemsByInvoice.get(String(row.id)) ?? 0,
        urls[0] ?? null,
        urls,
      );
    });

    const members: Membership[] = ((membersRes.data ?? []) as Row[])
      .map((row) => ({
        id: String(row.id),
        companyId: String(row.company_id),
        userId: String(row.user_id),
        role: row.role,
        status: row.status,
        createdAt: String(row.created_at),
        profile: profiles.get(String(row.user_id)) ?? null,
      }))
      .sort((a, b) => (a.role === "admin" ? -1 : b.role === "admin" ? 1 : 0));

    const membership: Membership =
      members.find((item) => item.userId === user.id) ?? {
        id: String(membershipRow.id),
        companyId,
        userId: user.id,
        role: membershipRow.role,
        status: "active",
        createdAt: String(membershipRow.created_at),
        profile,
      };

    const warehouses = ((warehousesRes.data ?? []) as Row[]).map(mapWarehouse);
    const settingsRow = settingsRes.data as Row | null;
    const settings: CompanySettings = {
      companyId,
      lowStockEmail: settingsRow?.low_stock_email ?? true,
      lowStockWhatsapp: settingsRow?.low_stock_whatsapp ?? false,
      whatsappNumber: String(settingsRow?.whatsapp_number ?? ""),
      alertEmail: String(settingsRow?.alert_email ?? profile.email),
      defaultWarehouseId: settingsRow?.default_warehouse_id
        ? String(settingsRow.default_warehouse_id)
        : warehouses.find((w) => w.isDefault)?.id ?? warehouses[0]?.id ?? null,
    };

    let debts: LoadResult["debts"] = [];
    try {
      const { data: debtsData, error: debtsError } = await client
        .from("customer_debts")
        .select("*")
        .eq("company_id", companyId)
        .order("created_at", { ascending: false })
        .limit(1000);
      if (!debtsError && Array.isArray(debtsData)) {
        debts = (debtsData as Row[]).map((row) => ({
          id: String(row.id),
          companyId: String(row.company_id),
          customerId: row.customer_id ? String(row.customer_id) : null,
          customerName: String(row.customer_name ?? "Cliente"),
          description: row.description ? String(row.description) : null,
          amount: Number(row.amount ?? 0),
          dueDate: row.due_date ? String(row.due_date) : null,
          paidAt: row.paid_at ? String(row.paid_at) : null,
          status: row.status === "paid" ? ("paid" as const) : ("open" as const),
          notes: row.notes ? String(row.notes) : null,
          createdAt: String(row.created_at ?? new Date().toISOString()),
        }));
      }
    } catch {
      debts = [];
    }

    return {
      user: {
        id: user.id,
        email: user.email ?? profile.email,
        fullName: profile.fullName,
        avatarUrl: profile.avatarUrl,
        role: membership.role,
        companyId,
        companyName: this.companyName,
        demo: false,
      },
      company: {
        id: companyId,
        name: this.companyName,
        cnpj: company.cnpj ? String(company.cnpj) : null,
        createdAt: String(company.created_at),
      },
      membership,
      products,
      categories: ((categoriesRes.data ?? []) as Row[]).map(mapCategory),
      warehouses,
      movements: ((movementsRes.data ?? []) as Row[]).map(mapMovement),
      customers: ((customersRes.data ?? []) as Row[]).map((row) => ({
        id: String(row.id),
        companyId: String(row.company_id),
        name: String(row.name),
        document: row.document ? String(row.document) : null,
        phone: row.phone ? String(row.phone) : null,
        email: row.email ? String(row.email) : null,
        notes: row.notes ? String(row.notes) : null,
        createdAt: String(row.created_at),
      })),
      debts,
      invoices,
      invoiceItems,
      members,
      invites: ((invitesRes.data ?? []) as Row[]).map(mapInvite),
      settings,
      systemRecords: ((systemRecordsRes.data ?? []) as Row[]).map(mapSystemRecord),
    };
  }

  async createProduct(input: ProductInput) {
    const client = sb();
    const { companyId, userId } = this.requireContext();

    const { data, error } = await client
      .from("products")
      .insert({
        company_id: companyId,
        name: input.name.trim(),
        description: input.description?.trim() ?? "",
        sku: input.sku.trim(),
        barcode: input.barcode?.trim() || null,
        category_id: input.categoryId || null,
        unit: input.unit,
        cost: input.cost,
        price: input.price,
        stock: 0,
        min_stock: input.minStock,
        expiry_date: input.expiryDate || null,
        image_url: input.imageUrl || null,
        created_by: userId,
      })
      .select("*")
      .single();

    if (error) friendlyDbError(error);

    const product = mapProduct(data, input.imageUrl ? [input.imageUrl] : []);
    if (input.imageUrl) {
      await client.from("product_images").insert({
        company_id: companyId,
        product_id: product.id,
        url: input.imageUrl,
        is_primary: true,
      });
    }

    if ((input.stock ?? 0) > 0) {
      const { error: movementError } = await client.rpc("apply_stock_movement", {
        p_product_id: product.id,
        p_type: "entrada",
        p_quantity: input.stock,
        p_reason: "Saldo inicial do cadastro",
        p_warehouse_id: null,
        p_invoice_id: null,
        p_unit_cost: input.cost,
      });
      if (movementError) friendlyDbError(movementError);
      product.stock = Number(input.stock);
    }

    return product;
  }

  async updateProduct(id: string, input: ProductInput) {
    const client = sb();
    const { companyId } = this.requireContext();

    const payload: Row = {
      name: input.name.trim(),
      description: input.description?.trim() ?? "",
      sku: input.sku.trim(),
      barcode: input.barcode?.trim() || null,
      category_id: input.categoryId || null,
      unit: input.unit,
      cost: input.cost,
      price: input.price,
      min_stock: input.minStock,
      expiry_date: input.expiryDate || null,
      updated_at: new Date().toISOString(),
    };
    if (input.imageUrl !== undefined) payload.image_url = input.imageUrl;

    const { error } = await client
      .from("products")
      .update(payload)
      .eq("id", id)
      .eq("company_id", companyId);

    if (error) friendlyDbError(error);

    if (input.gallery) {
      await client.from("product_images").delete().eq("product_id", id).eq("company_id", companyId);
      const unique = Array.from(new Set(input.gallery.filter(Boolean)));
      if (unique.length) {
        await client.from("product_images").insert(
          unique.map((url, index) => ({
            company_id: companyId,
            product_id: id,
            url,
            is_primary: index === 0,
          })),
        );
      }
    }
  }

  async deleteProduct(id: string) {
    const client = sb();
    const { companyId } = this.requireContext();
    const { error } = await client
      .from("products")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", id)
      .eq("company_id", companyId);
    if (error) friendlyDbError(error);
  }

  async createCategory(name: string) {
    const client = sb();
    const { companyId } = this.requireContext();
    const { data: existing } = await client
      .from("categories")
      .select("*")
      .eq("company_id", companyId)
      .ilike("name", name.trim())
      .maybeSingle();
    if (existing) return mapCategory(existing);

    const color = CATEGORY_COLORS[Math.floor(Math.random() * CATEGORY_COLORS.length)];
    const { data, error } = await client
      .from("categories")
      .insert({ company_id: companyId, name: name.trim(), color })
      .select("*")
      .single();
    if (error) friendlyDbError(error);
    return mapCategory(data);
  }

  async createWarehouse(input: { name: string; city?: string | null }) {
    const client = sb();
    const { companyId } = this.requireContext();
    const { count } = await client
      .from("warehouses")
      .select("id", { count: "exact", head: true })
      .eq("company_id", companyId);
    const isFirst = (count ?? 0) === 0;

    const { data, error } = await client
      .from("warehouses")
      .insert({
        company_id: companyId,
        name: input.name.trim(),
        city: input.city?.trim() || null,
        is_default: isFirst,
      })
      .select("*")
      .single();
    if (error) friendlyDbError(error);

    if (isFirst) {
      await client
        .from("company_settings")
        .update({ default_warehouse_id: data.id })
        .eq("company_id", companyId);
    }
    return mapWarehouse(data);
  }

  async updateWarehouse(id: string, input: { name: string; city?: string | null }) {
    const client = sb();
    const { companyId } = this.requireContext();
    const { error } = await client
      .from("warehouses")
      .update({ name: input.name.trim(), city: input.city?.trim() || null })
      .eq("id", id)
      .eq("company_id", companyId);
    if (error) friendlyDbError(error);
  }

  async deleteWarehouse(id: string) {
    const client = sb();
    const { companyId } = this.requireContext();
    const { data: warehouse } = await client
      .from("warehouses")
      .select("is_default")
      .eq("id", id)
      .eq("company_id", companyId)
      .maybeSingle();
    if (warehouse?.is_default) {
      throw new Error("O depósito principal não pode ser excluído. Defina outro como principal.");
    }
    const { count } = await client
      .from("warehouses")
      .select("id", { count: "exact", head: true })
      .eq("company_id", companyId);
    if ((count ?? 0) <= 1) throw new Error("É necessário manter pelo menos um depósito.");

    const { error } = await client.from("warehouses").delete().eq("id", id).eq("company_id", companyId);
    if (error) friendlyDbError(error);
  }

  async createMovement(input: Parameters<DataClient["createMovement"]>[0]) {
    const client = sb();
    this.requireContext();
    const { error } = await client.rpc("apply_stock_movement", {
      p_product_id: input.productId,
      p_type: input.type,
      p_quantity: input.quantity,
      p_reason: input.reason?.trim() || null,
      p_warehouse_id: input.warehouseId || null,
      p_invoice_id: input.invoiceId || null,
      p_unit_cost: input.unitCost ?? null,
      p_customer_id: input.customerId || null,
    });
    if (error) friendlyDbError(error);
  }

  async listCustomers() {
    const client = sb();
    const { companyId } = this.requireContext();
    const { data, error } = await client
      .from("customers")
      .select("*")
      .eq("company_id", companyId)
      .order("name", { ascending: true });
    if (error) friendlyDbError(error);
    return ((data ?? []) as Row[]).map((row) => ({
      id: String(row.id),
      companyId: String(row.company_id),
      name: String(row.name),
      document: row.document ? String(row.document) : null,
      phone: row.phone ? String(row.phone) : null,
      email: row.email ? String(row.email) : null,
      notes: row.notes ? String(row.notes) : null,
      createdAt: String(row.created_at),
    }));
  }

  async createCustomer(input: CustomerInput) {
    const client = sb();
    const { companyId } = this.requireContext();
    const user = await client.auth.getUser();
    const { data, error } = await client
      .from("customers")
      .insert({
        company_id: companyId,
        name: input.name.trim(),
        document: input.document?.trim() || null,
        phone: input.phone?.trim() || null,
        email: input.email?.trim() || null,
        notes: input.notes?.trim() || null,
        created_by: user.data.user?.id,
      })
      .select("*")
      .single();
    if (error) friendlyDbError(error);
    return {
      id: String(data.id),
      companyId: String(data.company_id),
      name: String(data.name),
      document: data.document ? String(data.document) : null,
      phone: data.phone ? String(data.phone) : null,
      email: data.email ? String(data.email) : null,
      notes: data.notes ? String(data.notes) : null,
      createdAt: String(data.created_at),
    };
  }

  async updateCustomer(id: string, input: CustomerInput) {
    const client = sb();
    const { companyId } = this.requireContext();
    const { error } = await client
      .from("customers")
      .update({
        name: input.name.trim(),
        document: input.document?.trim() || null,
        phone: input.phone?.trim() || null,
        email: input.email?.trim() || null,
        notes: input.notes?.trim() || null,
      })
      .eq("id", id)
      .eq("company_id", companyId);
    if (error) friendlyDbError(error);
  }

  async deleteCustomer(id: string) {
    const client = sb();
    const { companyId } = this.requireContext();
    const { error } = await client.from("customers").delete().eq("id", id).eq("company_id", companyId);
    if (error) friendlyDbError(error);
  }

  async importCustomers(items: CustomerInput[]) {
    const client = sb();
    const { companyId } = this.requireContext();
    const user = await client.auth.getUser();
    const existing = await this.listCustomers();
    const rows = items
      .filter((item) => item.name?.trim().length >= 2)
      .map((item) => ({
        company_id: companyId,
        name: item.name.trim(),
        document: item.document?.trim() || null,
        phone: item.phone?.trim() || null,
        email: item.email?.trim() || null,
        notes: item.notes?.trim() || null,
        created_by: user.data.user?.id,
      }))
      .filter((row) => {
        const digits = row.document?.replace(/\D/g, "");
        return !existing.some((customer) =>
          digits
            ? customer.document?.replace(/\D/g, "") === digits
            : customer.name.toLowerCase() === row.name.toLowerCase(),
        );
      });
    if (rows.length) {
      const { error } = await client.from("customers").insert(rows);
      if (error) friendlyDbError(error);
    }
    return { created: rows.length, skipped: items.length - rows.length };
  }

  async createDebt(input: CustomerDebtInput) {
    const client = sb();
    const { companyId } = this.requireContext();
    const name = input.customerName?.trim();
    if (!name || name.length < 2) throw new Error("Informe o nome do cliente.");
    const amount = Number(input.amount);
    if (!(amount > 0)) throw new Error("Informe um valor maior que zero.");

    let customerId = input.customerId ?? null;
    if (!customerId) {
      const { data: existing } = await client
        .from("customers")
        .select("id,name")
        .eq("company_id", companyId)
        .ilike("name", name)
        .maybeSingle();
      if (existing?.id) customerId = String(existing.id);
      else {
        const { data: createdCustomer, error: customerError } = await client
          .from("customers")
          .insert({ company_id: companyId, name })
          .select("id")
          .single();
        if (customerError) friendlyDbError(customerError);
        customerId = String(createdCustomer.id);
      }
    }

    const payload = {
      company_id: companyId,
      customer_id: customerId,
      customer_name: name,
      description: input.description?.trim() || null,
      amount: Number(amount.toFixed(2)),
      due_date: input.dueDate || null,
      status: "open",
      paid_at: null,
      notes: input.notes?.trim() || null,
    };
    const { data, error } = await client.from("customer_debts").insert(payload).select("*").single();
    if (error) friendlyDbError(error);
    return {
      id: String(data.id),
      companyId: String(data.company_id),
      customerId: data.customer_id ? String(data.customer_id) : null,
      customerName: String(data.customer_name ?? name),
      description: data.description ? String(data.description) : null,
      amount: Number(data.amount ?? amount),
      dueDate: data.due_date ? String(data.due_date) : null,
      paidAt: data.paid_at ? String(data.paid_at) : null,
      status: data.status === "paid" ? ("paid" as const) : ("open" as const),
      notes: data.notes ? String(data.notes) : null,
      createdAt: String(data.created_at ?? new Date().toISOString()),
    };
  }

  async updateDebt(id: string, input: Partial<CustomerDebtInput> & { status?: "open" | "paid" }) {
    const client = sb();
    const { companyId } = this.requireContext();
    const patch: Record<string, unknown> = {};
    if (input.customerName !== undefined) patch.customer_name = input.customerName.trim();
    if (input.customerId !== undefined) patch.customer_id = input.customerId || null;
    if (input.description !== undefined) patch.description = input.description?.trim() || null;
    if (input.amount !== undefined) patch.amount = Number(Number(input.amount).toFixed(2));
    if (input.dueDate !== undefined) patch.due_date = input.dueDate || null;
    if (input.notes !== undefined) patch.notes = input.notes?.trim() || null;
    if (input.status !== undefined) {
      patch.status = input.status;
      patch.paid_at = input.status === "paid" ? new Date().toISOString() : null;
    }
    const { error } = await client.from("customer_debts").update(patch).eq("id", id).eq("company_id", companyId);
    if (error) friendlyDbError(error);
  }

  async markDebtPaid(id: string, paid: boolean) {
    const client = sb();
    const { companyId } = this.requireContext();
    const { error } = await client
      .from("customer_debts")
      .update({ status: paid ? "paid" : "open", paid_at: paid ? new Date().toISOString() : null })
      .eq("id", id)
      .eq("company_id", companyId);
    if (error) friendlyDbError(error);
  }

  async deleteDebt(id: string) {
    const client = sb();
    const { companyId } = this.requireContext();
    const { error } = await client.from("customer_debts").delete().eq("id", id).eq("company_id", companyId);
    if (error) friendlyDbError(error);
  }

  async importDebts(items: CustomerDebtInput[]) {
    let created = 0;
    let skipped = 0;
    for (const item of items) {
      try {
        await this.createDebt(item);
        created += 1;
      } catch {
        skipped += 1;
      }
    }
    return { created, skipped };
  }

  async commitInvoice(review: InvoiceReview) {
    const client = sb();
    const { companyId } = this.requireContext();

    const sources = review.files?.length ? review.files : review.file ? [review.file] : [];
    const paths: string[] = [];
    for (const file of sources) {
      const path = `${companyId}/${crypto.randomUUID()}.${extFor(file)}`;
      const { error: uploadError } = await client.storage
        .from("invoice-files")
        .upload(path, file, {
          contentType: file.type,
          upsert: false,
        });
      if (uploadError) {
        throw new Error("Não foi possível guardar os arquivos da nota fiscal. Tente novamente.");
      }
      paths.push(path);
    }
    const filePath = paths[0] ?? null;

    const payload = {
      company_id: companyId,
      supplier_name: review.supplierName,
      supplier_cnpj: review.supplierCnpj,
      number: review.number,
      issue_date: review.issueDate,
      warehouse_id: review.warehouseId,
      file_path: filePath,
      items: review.items.map((item) => ({
        description: item.description,
        barcode: item.barcode,
        ncm: item.ncm,
        quantity: item.quantity,
        unit: item.unit,
        unit_price: item.unitPrice,
        total: item.quantity * item.unitPrice,
        product_id: item.productId,
        create_new: item.createNew,
        category_id: item.categoryId ?? null,
        min_stock: item.minStock ?? null,
        price: item.price ?? null,
        expiry_date: item.expiryDate ?? null,
        image_url: item.imageUrl ?? null,
      })),
    };

    const { data, error } = await client.rpc("commit_invoice", { p_payload: payload });
    if (error) friendlyDbError(error);

    if (paths.length > 1) {
      const { error: pagesError } = await client
        .from("invoices")
        .update({ file_paths: paths })
        .eq("id", String(data.invoice_id))
        .eq("company_id", companyId);
      if (pagesError) friendlyDbError(pagesError);
    }

    return {
      invoiceId: String(data.invoice_id),
      created: Number(data.created ?? 0),
      updated: Number(data.updated ?? 0),
    };
  }

  async importProducts(items: ImportCommitItem[], strategy: DuplicateStrategy) {
    const client = sb();
    const { companyId } = this.requireContext();
    const { data, error } = await client.rpc("import_stock", {
      p_company_id: companyId,
      p_items: items,
      p_strategy: strategy,
    });
    if (error) friendlyDbError(error);

    const result = data as {
      imported?: number;
      updated?: number;
      ignored?: number;
      errors?: Array<{ row: number; message: string }>;
    };
    return {
      imported: Number(result.imported ?? 0),
      updated: Number(result.updated ?? 0),
      ignored: Number(result.ignored ?? 0),
      errors: result.errors ?? [],
    } satisfies ImportCommitResult;
  }

  async updateSettings(input: Partial<Omit<CompanySettings, "companyId">>) {
    const client = sb();
    const { companyId } = this.requireContext();
    const payload: Row = {
      low_stock_email: input.lowStockEmail,
      low_stock_whatsapp: input.lowStockWhatsapp,
      whatsapp_number: input.whatsappNumber,
      alert_email: input.alertEmail,
      default_warehouse_id: input.defaultWarehouseId,
    };
    Object.keys(payload).forEach((key) => payload[key] === undefined && delete payload[key]);

    const { data: existing } = await client
      .from("company_settings")
      .select("company_id")
      .eq("company_id", companyId)
      .maybeSingle();

    if (!existing) {
      const { error } = await client
        .from("company_settings")
        .insert({ company_id: companyId, ...payload });
      if (error) friendlyDbError(error);
      return;
    }

    const { error } = await client
      .from("company_settings")
      .update(payload)
      .eq("company_id", companyId);
    if (error) friendlyDbError(error);
  }

  async inviteMember(email: string, role: Role) {
    const response = await fetch("/api/team/invite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, role }),
    });
    const json = (await response.json()) as {
      invite?: Invite;
      emailSent?: boolean;
      error?: string;
    };
    if (!response.ok || json.error) {
      throw new Error(json.error ?? "Não foi possível enviar o convite.");
    }
    if (!json.invite) throw new Error("Não foi possível criar o convite.");
    return { invite: json.invite, emailSent: Boolean(json.emailSent) };
  }

  async revokeInvite(id: string) {
    const client = sb();
    const { companyId } = this.requireContext();
    const { error } = await client
      .from("invites")
      .update({ status: "revoked" })
      .eq("id", id)
      .eq("company_id", companyId);
    if (error) friendlyDbError(error);
  }

  async updateMemberRole(membershipId: string, role: Role) {
    const client = sb();
    const { companyId } = this.requireContext();
    const { error } = await client
      .from("memberships")
      .update({ role })
      .eq("id", membershipId)
      .eq("company_id", companyId);
    if (error) friendlyDbError(error);
  }

  async removeMember(membershipId: string) {
    const client = sb();
    const { companyId } = this.requireContext();
    const { error } = await client
      .from("memberships")
      .delete()
      .eq("id", membershipId)
      .eq("company_id", companyId);
    if (error) friendlyDbError(error);
  }

  async uploadProductImage(file: File, productId: string) {
    const client = sb();
    const { companyId } = this.requireContext();
    const path = `${companyId}/${productId}/${crypto.randomUUID()}.${extFor(file)}`;
    const { error } = await client.storage.from("product-images").upload(path, file, {
      contentType: file.type,
      upsert: false,
    });
    if (error) throw new Error("Não foi possível enviar a foto. Tente novamente.");

    const { data: publicUrl } = client.storage.from("product-images").getPublicUrl(path);
    const url = publicUrl.publicUrl;

    await client.from("products").update({ image_url: url }).eq("id", productId);
    await client.from("product_images").insert({
      company_id: companyId,
      product_id: productId,
      url,
      is_primary: true,
    });

    return url;
  }

  async uploadProductGalleryImage(file: File, productId: string) {
    const client = sb();
    const { companyId } = this.requireContext();
    const path = `${companyId}/${productId}/${crypto.randomUUID()}.${extFor(file)}`;
    const { error } = await client.storage.from("product-images").upload(path, file, {
      contentType: file.type,
      upsert: false,
    });
    if (error) throw new Error("Não foi possível enviar a foto. Tente novamente.");

    const { data: publicUrl } = client.storage.from("product-images").getPublicUrl(path);
    const url = publicUrl.publicUrl;
    await client.from("product_images").insert({
      company_id: companyId,
      product_id: productId,
      url,
      is_primary: false,
    });
    return url;
  }

  async uploadInvoiceFile(file: File, invoiceId: string) {
    const client = sb();
    const { companyId } = this.requireContext();
    const path = `${companyId}/${invoiceId}.${extFor(file)}`;
    const { error } = await client.storage.from("invoice-files").upload(path, file, {
      contentType: file.type,
    });
    if (error) throw new Error("Não foi possível enviar o arquivo da nota.");
    const { data } = await client.storage.from("invoice-files").createSignedUrl(path, 3600);
    return { url: data?.signedUrl ?? null, path };
  }

  async listSystemRecords(kind?: string) {
    const client = sb();
    const { companyId } = this.requireContext();
    let query = client.from("system_records").select("*").eq("company_id", companyId);
    if (kind) query = query.eq("kind", kind);
    const { data, error } = await query.order("created_at", { ascending: false });
    if (error) friendlyDbError(error);
    return ((data ?? []) as Row[]).map(mapSystemRecord);
  }

  async saveSystemRecord(input: SystemRecordInput & { id?: string }) {
    const client = sb();
    const { companyId } = this.requireContext();
    const user = await client.auth.getUser();
    if (input.id) {
      const { data, error } = await client
        .from("system_records")
        .update({
          title: input.title.trim() || "Sem título",
          data: input.data ?? {},
          status: input.status ?? null,
          due_date: input.dueDate ?? null,
          amount: input.amount ?? null,
        })
        .eq("id", input.id)
        .eq("company_id", companyId)
        .select("*")
        .single();
      if (error) friendlyDbError(error);
      return mapSystemRecord(data as Row);
    }
    const { data, error } = await client
      .from("system_records")
      .insert({
        company_id: companyId,
        kind: input.kind,
        title: input.title.trim() || "Sem título",
        data: input.data ?? {},
        status: input.status ?? null,
        due_date: input.dueDate ?? null,
        amount: input.amount ?? null,
        created_by: user.data.user?.id,
      })
      .select("*")
      .single();
    if (error) friendlyDbError(error);
    return mapSystemRecord(data as Row);
  }

  async deleteSystemRecord(id: string) {
    const client = sb();
    const { companyId } = this.requireContext();
    const { error } = await client.from("system_records").delete().eq("id", id).eq("company_id", companyId);
    if (error) friendlyDbError(error);
  }

  async exportData() {
    const client = sb();
    const { companyId } = this.requireContext();
    const [company, products, categories, warehouses, movements, customers, invoices, invoiceItems, settings] =
      await Promise.all([
        client.from("companies").select("*").eq("id", companyId).maybeSingle(),
        client.from("products").select("*").eq("company_id", companyId),
        client.from("categories").select("*").eq("company_id", companyId),
        client.from("warehouses").select("*").eq("company_id", companyId),
        client.from("stock_movements").select("*").eq("company_id", companyId),
        client.from("customers").select("*").eq("company_id", companyId),
        client.from("invoices").select("*").eq("company_id", companyId),
        client.from("invoice_items").select("*").eq("company_id", companyId),
        client.from("company_settings").select("*").eq("company_id", companyId).maybeSingle(),
      ]);

    return {
      exportedAt: new Date().toISOString(),
      company: company.data,
      products: products.data ?? [],
      categories: categories.data ?? [],
      warehouses: warehouses.data ?? [],
      movements: movements.data ?? [],
      customers: customers.data ?? [],
      invoices: invoices.data ?? [],
      invoice_items: invoiceItems.data ?? [],
      settings: settings.data,
    };
  }

  async deleteAccount() {
    const client = sb();
    const { error } = await client.rpc("delete_my_account");
    if (error) friendlyDbError(error);
    await client.auth.signOut();
  }
}

export { fileToPreviewDataUrl };
