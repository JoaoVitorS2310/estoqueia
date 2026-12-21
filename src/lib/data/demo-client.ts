import type {
  Category,
  CompanySettings,
  Customer,
  CustomerInput,
  DuplicateStrategy,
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
import type { DataClient, ImportCommitItem, LoadResult } from "@/lib/data/client";
import {
  mutateDemoDb,
  readDemoDb,
  rememberDemoId,
  resetDemoDb,
} from "@/lib/demo/db";
import { endDemoSession } from "@/lib/demo/session";
import { DEMO_ADMIN_ID } from "@/lib/demo/seed";
import { CATEGORY_COLORS, parseUnit } from "@/lib/constants";
import { normalizeText, slugify } from "@/lib/utils";
import { fileToPreviewDataUrl } from "@/lib/files";

function uid() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function fail(message: string): never {
  throw new Error(message);
}

function currentProfile(db: ReturnType<typeof readDemoDb>) {
  return db.profiles.find((p) => p.id === DEMO_ADMIN_ID) ?? db.profiles[0];
}

function activeProducts(db: ReturnType<typeof readDemoDb>) {
  return db.products.filter((p) => !p.deletedAt);
}

function assertUnique(
  db: ReturnType<typeof readDemoDb>,
  sku: string,
  barcode: string | null,
  excludeId?: string,
) {
  const normalizedSku = normalizeText(sku);
  const digits = barcode ? barcode.replace(/\D+/g, "") : "";
  const conflict = activeProducts(db).find(
    (p) =>
      p.id !== excludeId &&
      (normalizeText(p.sku) === normalizedSku ||
        (digits && p.barcode && p.barcode.replace(/\D+/g, "") === digits)),
  );
  if (conflict) {
    fail(
      `Já existe um produto com este ${normalizeText(conflict.sku) === normalizedSku ? "SKU" : "código de barras"}: ${conflict.name}.`,
    );
  }
}

function generateSku(db: ReturnType<typeof readDemoDb>, base: string) {
  const cleaned = slugify(base).toUpperCase().slice(0, 22) || "PROD";
  let candidate = cleaned;
  let counter = 2;
  while (activeProducts(db).some((p) => normalizeText(p.sku) === normalizeText(candidate))) {
    candidate = `${cleaned}-${counter++}`;
  }
  return candidate;
}

function findCategory(db: ReturnType<typeof readDemoDb>, name: string | null | undefined) {
  if (!name?.trim()) return null;
  const normalized = normalizeText(name);
  const existing = db.categories.find((c) => normalizeText(c.name) === normalized);
  if (existing) return existing;
  const category: Category = {
    id: uid(),
    companyId: db.company.id,
    name: name.trim(),
    color: CATEGORY_COLORS[db.categories.length % CATEGORY_COLORS.length],
  };
  db.categories.push(category);
  return category;
}

function applyMovement(
  db: ReturnType<typeof readDemoDb>,
  input: MovementInput,
): Movement {
  const product = db.products.find((p) => p.id === input.productId && !p.deletedAt);
  if (!product) fail("Produto não encontrado. Atualize a página e tente novamente.");

  const quantity = Number(input.quantity);
  if (!Number.isFinite(quantity) || quantity < 0) fail("Informe uma quantidade válida.");

  const isOut = input.type === "saida" || input.type === "perda";
  let storedQuantity = quantity;
  let newStock = product.stock;

  if (input.type === "ajuste") {
    storedQuantity = quantity - product.stock;
    if (storedQuantity === 0) fail("O saldo informado é igual ao saldo atual do produto.");
    newStock = quantity;
  } else if (isOut) {
    if (quantity === 0) fail("Informe uma quantidade maior que zero.");
    if (quantity > product.stock) {
      fail(
        `Estoque insuficiente: o produto tem ${product.stock} ${product.unit} disponíveis.`,
      );
    }
    newStock = product.stock - quantity;
  } else {
    if (quantity === 0) fail("Informe uma quantidade maior que zero.");
    newStock = product.stock + quantity;
  }

  const warehouse =
    db.warehouses.find((w) => w.id === (input.warehouseId ?? db.settings.defaultWarehouseId)) ??
    db.warehouses[0] ??
    null;
  const profile = currentProfile(db);

  const movement: Movement = {
    id: uid(),
    companyId: db.company.id,
    productId: product.id,
    productName: product.name,
    warehouseId: warehouse?.id ?? null,
    warehouseName: warehouse?.name ?? null,
    type: input.type,
    quantity: storedQuantity,
    previousStock: product.stock,
    newStock,
    unitCost: input.unitCost ?? product.cost,
    reason: input.reason?.trim() || null,
    invoiceId: input.invoiceId ?? null,
    invoiceNumber: null,
    customerId: input.customerId ?? null,
    customerName: input.customerId
      ? (db.customers.find((c) => c.id === input.customerId)?.name ?? null)
      : null,
    userId: profile.id,
    userName: profile.fullName,
    createdAt: new Date().toISOString(),
  };

  product.stock = newStock;
  product.updatedAt = movement.createdAt;
  if (input.type === "entrada" && typeof input.unitCost === "number" && input.unitCost > 0) {
    product.cost = input.unitCost;
  }

  db.movements.unshift(movement);
  return movement;
}

function buildProduct(
  db: ReturnType<typeof readDemoDb>,
  input: ProductInput,
  options: { stock?: number; imageUrl?: string | null; categoryId?: string | null } = {},
): Product {
  const now = new Date().toISOString();
  const category =
    options.categoryId !== undefined
      ? db.categories.find((c) => c.id === options.categoryId) ?? null
      : findCategory(db, null);
  return {
    id: uid(),
    companyId: db.company.id,
    name: input.name.trim(),
    description: input.description?.trim() ?? "",
    sku: input.sku.trim(),
    barcode: input.barcode?.trim() || null,
    categoryId: category?.id ?? null,
    unit: parseUnit(input.unit),
    cost: Number(input.cost),
    price: Number(input.price),
    stock: 0,
    minStock: Number(input.minStock),
    expiryDate: input.expiryDate || null,
    imageUrl: options.imageUrl ?? input.imageUrl ?? null,
    gallery: input.gallery ?? (options.imageUrl ? [options.imageUrl] : []),
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
}

function movementReason(type: Movement["type"], custom?: string | null): string | undefined {
  if (custom?.trim()) return custom.trim();
  return type === "entrada" ? "Entrada de estoque" : type === "saida" ? "Saída de estoque" : undefined;
}

export const demoClient: DataClient = {
  mode: "demo",

  async load(): Promise<LoadResult> {
    const db = readDemoDb();
    const membership = db.memberships[0];
    const profile = currentProfile(db);
    if (!membership || !profile) fail("Dados de demonstração indisponíveis. Recarregue a página.");

    return {
      user: {
        id: profile.id,
        email: profile.email,
        fullName: profile.fullName,
        avatarUrl: profile.avatarUrl,
        role: membership.role,
        companyId: db.company.id,
        companyName: db.company.name,
        demo: true,
      },
      company: db.company,
      membership: { ...membership, profile },
      products: activeProducts(db).sort((a, b) => a.name.localeCompare(b.name, "pt-BR")),
      categories: [...db.categories].sort((a, b) => a.name.localeCompare(b.name, "pt-BR")),
      warehouses: db.warehouses,
      movements: db.movements,
      customers: db.customers,
      debts: [...(db.debts ?? [])].sort((a, b) => {
        if (a.status !== b.status) return a.status === "open" ? -1 : 1;
        return (b.createdAt ?? "").localeCompare(a.createdAt ?? "");
      }),
      invoices: db.invoices,
      invoiceItems: db.invoiceItems,
      members: db.memberships
        .map((m) => ({ ...m, profile: db.profiles.find((p) => p.id === m.userId) ?? null }))
        .sort((a, b) => (a.role === "admin" ? -1 : b.role === "admin" ? 1 : 0)),
      invites: db.invites.filter((i) => i.status === "pending"),
      settings: db.settings,
      systemRecords: [...(db.systemRecords ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    };
  },

  async createProduct(input) {
    return mutateDemoDb((db) => {
      assertUnique(db, input.sku, input.barcode ?? null);
      const product = buildProduct(db, input);
      rememberDemoId(product.id);
      const initialStock = Number(input.stock ?? 0);
      db.products.push(product);
      if (initialStock > 0) {
        applyMovement(db, {
          productId: product.id,
          type: "entrada",
          quantity: initialStock,
          reason: "Saldo inicial do cadastro",
          unitCost: input.cost,
        });
      }
      return product;
    });
  },

  async updateProduct(id, input) {
    mutateDemoDb((db) => {
      const product = db.products.find((p) => p.id === id && !p.deletedAt);
      if (!product) fail("Produto não encontrado.");
      assertUnique(db, input.sku, input.barcode ?? null, id);
      product.name = input.name.trim();
      product.description = input.description?.trim() ?? "";
      product.sku = input.sku.trim();
      product.barcode = input.barcode?.trim() || null;
      product.categoryId = input.categoryId || null;
      product.unit = parseUnit(input.unit);
      product.cost = Number(input.cost);
      product.price = Number(input.price);
      product.minStock = Number(input.minStock);
      product.expiryDate = input.expiryDate || null;
      product.updatedAt = new Date().toISOString();
      if (input.imageUrl !== undefined) {
        product.imageUrl = input.imageUrl;
        if (input.imageUrl && !product.gallery.includes(input.imageUrl)) {
          product.gallery = [input.imageUrl, ...product.gallery];
        }
      }
      if (input.gallery) product.gallery = input.gallery;
    });
  },

  async deleteProduct(id) {
    mutateDemoDb((db) => {
      const product = db.products.find((p) => p.id === id && !p.deletedAt);
      if (!product) fail("Produto não encontrado.");
      product.deletedAt = new Date().toISOString();
      product.updatedAt = product.deletedAt;
    });
  },

  async createCategory(name) {
    return mutateDemoDb((db) => {
      const trimmed = name?.trim() ?? "";
      if (!trimmed) fail("Informe o nome da categoria.");
      if (db.categories.some((c) => normalizeText(c.name) === normalizeText(trimmed))) {
        fail("Já existe uma categoria com este nome.");
      }
      const category = findCategory(db, trimmed);
      if (!category) fail("Informe o nome da categoria.");
      return category;
    });
  },

  async createWarehouse(input) {
    return mutateDemoDb((db) => {
      if (
        db.warehouses.some(
          (w) => normalizeText(w.name) === normalizeText(input.name),
        )
      ) {
        fail("Já existe um depósito com este nome.");
      }
      const warehouse: Warehouse = {
        id: uid(),
        companyId: db.company.id,
        name: input.name.trim(),
        city: input.city?.trim() || null,
        isDefault: db.warehouses.length === 0,
      };
      db.warehouses.push(warehouse);
      if (warehouse.isDefault) db.settings.defaultWarehouseId = warehouse.id;
      return warehouse;
    });
  },

  async updateWarehouse(id, input) {
    mutateDemoDb((db) => {
      const warehouse = db.warehouses.find((w) => w.id === id);
      if (!warehouse) fail("Depósito não encontrado.");
      warehouse.name = input.name.trim();
      warehouse.city = input.city?.trim() || null;
    });
  },

  async deleteWarehouse(id) {
    mutateDemoDb((db) => {
      const warehouse = db.warehouses.find((w) => w.id === id);
      if (!warehouse) fail("Depósito não encontrado.");
      if (warehouse.isDefault) fail("O depósito principal não pode ser excluído.");
      if (db.warehouses.length <= 1) fail("É necessário manter pelo menos um depósito.");
      db.warehouses = db.warehouses.filter((w) => w.id !== id);
      if (db.settings.defaultWarehouseId === id) {
        db.settings.defaultWarehouseId = db.warehouses[0]?.id ?? null;
      }
    });
  },

  async createMovement(input) {
    mutateDemoDb((db) => {
      applyMovement(db, {
        ...input,
        reason: movementReason(input.type, input.reason),
      });
    });
  },

  async listCustomers() {
    return [...readDemoDb().customers].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  },

  async createCustomer(input) {
    return mutateDemoDb((db) => {
      const name = input.name.trim();
      if (name.length < 2) fail("Informe o nome do cliente.");
      const document = input.document?.trim() || null;
      if (document && db.customers.some((c) => c.document && c.document.replace(/\D/g, "") === document.replace(/\D/g, ""))) {
        fail("Já existe um cliente com este CPF/CNPJ.");
      }
      const customer: Customer = {
        id: uid(),
        companyId: db.company.id,
        name,
        document,
        phone: input.phone?.trim() || null,
        email: input.email?.trim() || null,
        notes: input.notes?.trim() || null,
        createdAt: new Date().toISOString(),
      };
      db.customers.push(customer);
      return customer;
    });
  },

  async updateCustomer(id, input) {
    mutateDemoDb((db) => {
      const customer = db.customers.find((c) => c.id === id);
      if (!customer) fail("Cliente não encontrado.");
      const name = input.name.trim();
      if (name.length < 2) fail("Informe o nome do cliente.");
      const document = input.document?.trim() || null;
      if (document && db.customers.some((c) => c.id !== id && c.document && c.document.replace(/\D/g, "") === document.replace(/\D/g, ""))) {
        fail("Já existe um cliente com este CPF/CNPJ.");
      }
      customer.name = name;
      customer.document = document;
      customer.phone = input.phone?.trim() || null;
      customer.email = input.email?.trim() || null;
      customer.notes = input.notes?.trim() || null;
    });
  },

  async deleteCustomer(id) {
    mutateDemoDb((db) => {
      const index = db.customers.findIndex((c) => c.id === id);
      if (index < 0) fail("Cliente não encontrado.");
      db.customers.splice(index, 1);
      db.movements.forEach((movement) => {
        if (movement.customerId === id) {
          movement.customerId = null;
          movement.customerName = null;
        }
      });
    });
  },

  async importCustomers(items) {
    return mutateDemoDb((db) => {
      let created = 0;
      let skipped = 0;
      for (const input of items) {
        const name = input.name?.trim();
        if (!name || name.length < 2) {
          skipped += 1;
          continue;
        }
        const document = input.document?.trim() || null;
        const duplicate = db.customers.some((c) =>
          document
            ? c.document && c.document.replace(/\D/g, "") === document.replace(/\D/g, "")
            : normalizeText(c.name) === normalizeText(name),
        );
        if (duplicate) {
          skipped += 1;
          continue;
        }
        db.customers.push({
          id: uid(),
          companyId: db.company.id,
          name,
          document,
          phone: input.phone?.trim() || null,
          email: input.email?.trim() || null,
          notes: input.notes?.trim() || null,
          createdAt: new Date().toISOString(),
        });
        created += 1;
      }
      return { created, skipped };
    });
  },

  async createDebt(input) {
    return mutateDemoDb((db) => {
      const name = input.customerName?.trim();
      if (!name || name.length < 2) fail("Informe o nome do cliente.");
      const amount = Number(input.amount);
      if (!(amount > 0)) fail("Informe um valor maior que zero.");

      let customerId = input.customerId ?? null;
      if (customerId && !db.customers.some((c) => c.id === customerId)) customerId = null;
      if (!customerId) {
        const existing = db.customers.find((c) => normalizeText(c.name) === normalizeText(name));
        if (existing) customerId = existing.id;
        else {
          const customer = {
            id: uid(),
            companyId: db.company.id,
            name,
            document: null,
            phone: null,
            email: null,
            notes: null,
            createdAt: new Date().toISOString(),
          };
          db.customers.push(customer);
          customerId = customer.id;
        }
      }

      const debt = {
        id: uid(),
        companyId: db.company.id,
        customerId,
        customerName: name,
        description: input.description?.trim() || null,
        amount: Number(amount.toFixed(2)),
        dueDate: input.dueDate || null,
        paidAt: null,
        status: "open" as const,
        notes: input.notes?.trim() || null,
        createdAt: new Date().toISOString(),
      };
      if (!Array.isArray(db.debts)) db.debts = [];
      db.debts.unshift(debt);
      return debt;
    });
  },

  async updateDebt(id, input) {
    mutateDemoDb((db) => {
      const debt = (db.debts ?? []).find((item) => item.id === id);
      if (!debt) fail("Dívida não encontrada.");
      if (input.customerName !== undefined) {
        const name = input.customerName.trim();
        if (name.length < 2) fail("Informe o nome do cliente.");
        debt.customerName = name;
      }
      if (input.customerId !== undefined) debt.customerId = input.customerId || null;
      if (input.description !== undefined) debt.description = input.description?.trim() || null;
      if (input.amount !== undefined) {
        const amount = Number(input.amount);
        if (!(amount > 0)) fail("Informe um valor maior que zero.");
        debt.amount = Number(amount.toFixed(2));
      }
      if (input.dueDate !== undefined) debt.dueDate = input.dueDate || null;
      if (input.notes !== undefined) debt.notes = input.notes?.trim() || null;
      if (input.status !== undefined) {
        debt.status = input.status;
        debt.paidAt = input.status === "paid" ? debt.paidAt ?? new Date().toISOString() : null;
      }
    });
  },

  async markDebtPaid(id, paid) {
    mutateDemoDb((db) => {
      const debt = (db.debts ?? []).find((item) => item.id === id);
      if (!debt) fail("Dívida não encontrada.");
      debt.status = paid ? "paid" : "open";
      debt.paidAt = paid ? new Date().toISOString() : null;
    });
  },

  async deleteDebt(id) {
    mutateDemoDb((db) => {
      const list = db.debts ?? [];
      const index = list.findIndex((item) => item.id === id);
      if (index < 0) fail("Dívida não encontrada.");
      list.splice(index, 1);
      db.debts = list;
    });
  },

  async importDebts(items) {
    return mutateDemoDb((db) => {
      if (!Array.isArray(db.debts)) db.debts = [];
      let created = 0;
      let skipped = 0;
      for (const input of items) {
        const name = input.customerName?.trim();
        const amount = Number(input.amount);
        if (!name || name.length < 2 || !(amount > 0)) {
          skipped += 1;
          continue;
        }
        let customerId = input.customerId ?? null;
        if (!customerId) {
          const existing = db.customers.find((c) => normalizeText(c.name) === normalizeText(name));
          if (existing) customerId = existing.id;
          else {
            const customer = {
              id: uid(),
              companyId: db.company.id,
              name,
              document: null,
              phone: null,
              email: null,
              notes: null,
              createdAt: new Date().toISOString(),
            };
            db.customers.push(customer);
            customerId = customer.id;
          }
        }
        const duplicate = db.debts.some(
          (d) =>
            (d.customerId && customerId && d.customerId === customerId) ||
            (normalizeText(d.customerName) === normalizeText(name) &&
              Math.abs(Number(d.amount) - amount) < 0.01 &&
              (d.dueDate ?? "") === (input.dueDate ?? "") &&
              d.status === "open"),
        );
        if (duplicate) {
          skipped += 1;
          continue;
        }
        db.debts.unshift({
          id: uid(),
          companyId: db.company.id,
          customerId,
          customerName: name,
          description: input.description?.trim() || null,
          amount: Number(amount.toFixed(2)),
          dueDate: input.dueDate || null,
          paidAt: null,
          status: "open",
          notes: input.notes?.trim() || null,
          createdAt: new Date().toISOString(),
        });
        created += 1;
      }
      return { created, skipped };
    });
  },

  async listSystemRecords(kind) {
    const records = readDemoDb().systemRecords ?? [];
    return records
      .filter((record) => !kind || record.kind === kind)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async saveSystemRecord(input) {
    return mutateDemoDb((db) => {
      const now = new Date().toISOString();
      if (input.id) {
        const record = (db.systemRecords ?? []).find((item) => item.id === input.id);
        if (!record) fail("Registro não encontrado.");
        record.title = input.title.trim() || record.title;
        record.data = input.data ?? record.data;
        record.status = input.status ?? record.status;
        record.dueDate = input.dueDate ?? record.dueDate;
        record.amount = input.amount ?? record.amount;
        return record;
      }
      const record = {
        id: uid(),
        companyId: db.company.id,
        kind: input.kind,
        title: input.title.trim() || "Sem título",
        data: input.data ?? {},
        status: input.status ?? null,
        dueDate: input.dueDate ?? null,
        amount: input.amount ?? null,
        createdAt: now,
      };
      db.systemRecords = db.systemRecords ?? [];
      db.systemRecords.push(record);
      return record;
    });
  },

  async deleteSystemRecord(id) {
    mutateDemoDb((db) => {
      db.systemRecords = (db.systemRecords ?? []).filter((item) => item.id !== id);
    });
  },

  async commitInvoice(review) {
    const sources = review.files?.length ? review.files : review.file ? [review.file] : [];
    const previews = (await Promise.all(sources.map((item) => fileToPreviewDataUrl(item)))).filter(
      (url): url is string => Boolean(url),
    );
    const existing = review.existingFileUrl ? [review.existingFileUrl] : [];
    const attachments = [...previews, ...existing];

    return mutateDemoDb((db) => {
      const invoiceId = uid();
      rememberDemoId(invoiceId);
      const now = new Date().toISOString();
      const total = review.items.reduce(
        (sum, item) => sum + Number(item.quantity) * Number(item.unitPrice),
        0,
      );

      const number = review.number.trim();
      const supplierName = review.supplierName.trim() || "Fornecedor não identificado";
      const supplierDigits = review.supplierCnpj
        ? review.supplierCnpj.replace(/\D+/g, "")
        : "";

      if (
        number &&
        db.invoices.some((existing) => {
          if (existing.companyId !== db.company.id) return false;
          if (existing.number.trim().toLowerCase() !== number.toLowerCase()) return false;
          if (normalizeText(existing.supplierName) === normalizeText(supplierName)) return true;
          if (!supplierDigits) return false;
          const existingDigits = existing.supplierCnpj
            ? existing.supplierCnpj.replace(/\D+/g, "")
            : "";
          return existingDigits === supplierDigits;
        })
      ) {
        fail(
          `A nota ${number} já foi lançada para este fornecedor. Confira o histórico antes de lançar de novo.`,
        );
      }

      const invoice: Invoice = {
        id: invoiceId,
        companyId: db.company.id,
        supplierName,
        supplierCnpj: review.supplierCnpj?.trim() || null,
        number: number || "S/N",
        issueDate: review.issueDate || null,
        total: Number(total.toFixed(2)),
        fileUrl: attachments[0] ?? null,
        fileUrls: attachments,
        filePath: null,
        status: "confirmed",
        createdBy: currentProfile(db).id,
        createdAt: now,
        itemsCount: review.items.length,
      };
      db.invoices.unshift(invoice);

      let created = 0;
      let updated = 0;

      for (const item of review.items) {
        const digits = item.barcode ? item.barcode.replace(/\D+/g, "") : "";
        let product =
          (item.productId
            ? db.products.find((p) => p.id === item.productId && !p.deletedAt)
            : undefined) ??
          activeProducts(db).find(
            (p) =>
              (digits && p.barcode && p.barcode.replace(/\D+/g, "") === digits) ||
              normalizeText(p.name) === normalizeText(item.description),
          );

        if (!product) {
          const category = item.categoryId
            ? db.categories.find((c) => c.id === item.categoryId)
            : null;
          const sku = generateSku(
            db,
            item.barcode ? `NF-${item.barcode.slice(-8)}` : item.description.slice(0, 18),
          );
          product = {
            id: uid(),
            companyId: db.company.id,
            name: item.description.trim(),
            description: "Cadastrado automaticamente pela importação de nota fiscal.",
            sku,
            barcode: item.barcode?.trim() || null,
            categoryId: category?.id ?? null,
            unit: parseUnit(item.unit),
            cost: Number(item.cost ?? item.unitPrice),
            price: Number(item.price ?? item.unitPrice * 1.6),
            stock: 0,
            minStock: Number(item.minStock ?? 0),
            expiryDate: item.expiryDate || null,
            imageUrl: item.imageUrl || null,
            gallery: item.imageUrl ? [item.imageUrl] : [],
            createdAt: now,
            updatedAt: now,
            deletedAt: null,
          };
          db.products.push(product);
          created++;
        } else {
          updated++;
          product.cost = Number(item.cost ?? item.unitPrice);
          if (typeof item.price === "number" && item.price > 0) product.price = item.price;
          if (typeof item.minStock === "number") product.minStock = item.minStock;
          if (item.categoryId) product.categoryId = item.categoryId;
          if (item.imageUrl) {
            product.imageUrl = item.imageUrl;
            if (!product.gallery.includes(item.imageUrl)) {
              product.gallery = [item.imageUrl, ...product.gallery];
            }
          }
          if (item.expiryDate) product.expiryDate = item.expiryDate;
        }

        const movement = applyMovement(db, {
          productId: product.id,
          type: "entrada",
          quantity: item.quantity,
          reason: `Entrada por nota fiscal ${invoice.number}`,
          invoiceId,
          warehouseId: review.warehouseId,
          unitCost: item.unitPrice,
        });
        movement.invoiceNumber = invoice.number;

        const invoiceItem: InvoiceItem = {
          id: uid(),
          invoiceId,
          productId: product.id,
          description: item.description.trim(),
          barcode: item.barcode?.trim() || null,
          ncm: item.ncm?.trim() || null,
          quantity: Number(item.quantity),
          unit: (item.unit || product.unit).toUpperCase(),
          unitPrice: Number(item.unitPrice),
          total: Number((Number(item.quantity) * Number(item.unitPrice)).toFixed(2)),
          createdAt: now,
        };
        db.invoiceItems.push(invoiceItem);
      }

      return { invoiceId, created, updated };
    });
  },

  async importProducts(items, strategy) {
    return mutateDemoDb((db) => {
      const result: ImportCommitResult = {
        imported: 0,
        updated: 0,
        ignored: 0,
        errors: [],
      };
      const createdDuringImport = new Set<string>();

      items.forEach((item, index) => {
        try {
          const digits = item.barcode ? item.barcode.replace(/\D+/g, "") : "";
          const existing = activeProducts(db).find(
            (p) =>
              (item.sku && normalizeText(p.sku) === normalizeText(item.sku)) ||
              (digits && p.barcode && p.barcode.replace(/\D+/g, "") === digits) ||
              normalizeText(p.name) === normalizeText(item.name),
          );

          if (existing) {
            if (createdDuringImport.has(existing.id)) {
              result.ignored++;
              return;
            }
            if (strategy === "ignore") {
              result.ignored++;
              return;
            }
            if (strategy === "update") {
              const category = findCategory(db, item.category);
              existing.name = item.name;
              existing.barcode = item.barcode || existing.barcode;
              existing.cost = Number(item.cost);
              existing.price = Number(item.price);
              existing.minStock = Number(item.minStock);
              existing.unit = parseUnit(item.unit);
              existing.categoryId = category?.id ?? existing.categoryId;
              existing.expiryDate = item.expiry || null;
              existing.updatedAt = new Date().toISOString();

              if (Number(item.quantity) !== existing.stock) {
                applyMovement(db, {
                  productId: existing.id,
                  type: "ajuste",
                  quantity: Number(item.quantity),
                  reason: "Importação — saldo atualizado",
                });
              }
            } else if (strategy === "sum" && Number(item.quantity) > 0) {
              // Na soma apenas o saldo (e o custo, via entrada) muda; cadastro fica intacto.
              applyMovement(db, {
                productId: existing.id,
                type: "entrada",
                quantity: Number(item.quantity),
                reason: "Importação — soma de saldo",
                unitCost: Number(item.cost) || undefined,
              });
            }
            result.updated++;
            return;
          }

          const category = findCategory(db, item.category);
          const sku =
            item.sku?.trim() ||
            generateSku(db, item.barcode ? `IMP-${item.barcode.slice(-8)}` : item.name.slice(0, 18));

          const product = buildProduct(db, {
            name: item.name,
            sku,
            barcode: item.barcode,
            categoryId: category?.id ?? null,
            unit: parseUnit(item.unit),
            cost: Number(item.cost),
            price: Number(item.price),
            minStock: Number(item.minStock),
            expiryDate: item.expiry,
          });

          db.products.push(product);
          if (Number(item.quantity) > 0) {
            applyMovement(db, {
              productId: product.id,
              type: "entrada",
              quantity: Number(item.quantity),
              reason: "Importação de estoque",
              unitCost: Number(item.cost) || undefined,
            });
          }
          createdDuringImport.add(product.id);
          result.imported++;
        } catch (error) {
          result.errors.push({
            row: index + 1,
            message: error instanceof Error ? error.message : "Não foi possível importar esta linha.",
          });
        }
      });

      return result;
    });
  },

  async updateSettings(input) {
    mutateDemoDb((db) => {
      db.settings = {
        ...db.settings,
        ...input,
        companyId: db.company.id,
      } satisfies CompanySettings;
    });
  },

  async inviteMember(email, role) {
    return mutateDemoDb((db) => {
      const normalized = email.trim().toLowerCase();
      if (db.memberships.some((m) => {
        const profile = db.profiles.find((p) => p.id === m.userId);
        return profile?.email.toLowerCase() === normalized;
      })) {
        fail("Esta pessoa já faz parte da equipe.");
      }
      if (db.invites.some((i) => i.status === "pending" && i.email === normalized)) {
        fail("Já existe um convite pendente para este e-mail.");
      }
      const invite: Invite = {
        id: uid(),
        companyId: db.company.id,
        email: normalized,
        role: role as Role,
        token: uid(),
        status: "pending",
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
      };
      db.invites.unshift(invite);
      return { invite, emailSent: false };
    });
  },

  async revokeInvite(id) {
    mutateDemoDb((db) => {
      const invite = db.invites.find((i) => i.id === id);
      if (!invite) fail("Convite não encontrado.");
      invite.status = "revoked";
    });
  },

  async updateMemberRole(membershipId, role) {
    mutateDemoDb((db) => {
      const membership = db.memberships.find((m) => m.id === membershipId);
      if (!membership) fail("Membro não encontrado.");
      const adminCount = db.memberships.filter((m) => m.role === "admin").length;
      if (membership.role === "admin" && role !== "admin" && adminCount <= 1) {
        fail("A empresa precisa de pelo menos um administrador.");
      }
      membership.role = role;
    });
  },

  async removeMember(membershipId) {
    mutateDemoDb((db) => {
      const membership = db.memberships.find((m) => m.id === membershipId);
      if (!membership) fail("Membro não encontrado.");
      if (membership.role === "admin" && db.memberships.filter((m) => m.role === "admin").length <= 1) {
        fail("A empresa precisa de pelo menos um administrador.");
      }
      db.memberships = db.memberships.filter((m) => m.id !== membershipId);
    });
  },

  async uploadProductImage(file, productId) {
    const dataUrl = await fileToPreviewDataUrl(file);
    if (!dataUrl) fail("Não foi possível processar a imagem. Tente outra foto.");
    mutateDemoDb((db) => {
      const product = db.products.find((p) => p.id === productId);
      if (!product) fail("Produto não encontrado.");
      product.imageUrl = dataUrl;
      if (!product.gallery.includes(dataUrl)) product.gallery = [dataUrl, ...product.gallery];
      product.updatedAt = new Date().toISOString();
    });
    return dataUrl;
  },

  async uploadProductGalleryImage(file, productId) {
    const dataUrl = await fileToPreviewDataUrl(file);
    if (!dataUrl) fail("Não foi possível processar a imagem. Tente outra foto.");
    mutateDemoDb((db) => {
      const product = db.products.find((p) => p.id === productId);
      if (!product) fail("Produto não encontrado.");
      if (!product.gallery.includes(dataUrl)) product.gallery = [...product.gallery, dataUrl];
      product.updatedAt = new Date().toISOString();
    });
    return dataUrl;
  },

  async uploadInvoiceFile(file) {
    const url = await fileToPreviewDataUrl(file);
    return { url, path: null };
  },

  async exportData() {
    const db = readDemoDb();
    const profile = currentProfile(db);
    return {
      exportedAt: new Date().toISOString(),
      company: db.company,
      user: profile,
      products: db.products,
      categories: db.categories,
      warehouses: db.warehouses,
      movements: db.movements,
      customers: db.customers,
      debts: [...(db.debts ?? [])].sort((a, b) => {
        if (a.status !== b.status) return a.status === "open" ? -1 : 1;
        return (b.createdAt ?? "").localeCompare(a.createdAt ?? "");
      }),
      invoices: db.invoices,
      invoiceItems: db.invoiceItems,
      settings: db.settings,
    };
  },

  async deleteAccount() {
    resetDemoDb();
    endDemoSession();
  },
};

export type DemoMembership = Membership;
