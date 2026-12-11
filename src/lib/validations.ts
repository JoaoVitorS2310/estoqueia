import { z } from "zod";

const optionalText = z
  .string()
  .trim()
  .max(80, "Máximo de 80 caracteres")
  .optional()
  .transform((value) => (value ? value : null));

export const loginSchema = z.object({
  email: z.string().trim().min(1, "Informe seu e-mail").email("E-mail inválido"),
  password: z.string().min(1, "Informe sua senha"),
});

export const signupSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(3, "Informe seu nome completo")
      .max(100, "Nome muito longo"),
    companyName: z
      .string()
      .trim()
      .min(2, "Informe o nome da empresa")
      .max(100, "Nome muito longo"),
    email: z.string().trim().min(1, "Informe seu e-mail").email("E-mail inválido"),
    password: z
      .string()
      .min(8, "A senha precisa ter pelo menos 8 caracteres")
      .max(72, "Senha muito longa")
      .regex(/[A-Za-z]/, "Inclua pelo menos uma letra")
      .regex(/\d/, "Inclua pelo menos um número"),
    confirmPassword: z.string().min(1, "Confirme a senha"),
    consent: z.literal(true, {
      error: "Para criar a conta, aceite a Política de Privacidade e os Termos de Uso.",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não conferem",
    path: ["confirmPassword"],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().trim().min(1, "Informe seu e-mail").email("E-mail inválido"),
});

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "A senha precisa ter pelo menos 8 caracteres")
      .regex(/[A-Za-z]/, "Inclua pelo menos uma letra")
      .regex(/\d/, "Inclua pelo menos um número"),
    confirmPassword: z.string().min(1, "Confirme a senha"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não conferem",
    path: ["confirmPassword"],
  });

export const productSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Informe um nome com pelo menos 2 caracteres")
    .max(140, "Máximo de 140 caracteres"),
  description: z.string().trim().max(2000, "Descrição muito longa").optional().default(""),
  sku: z
    .string()
    .trim()
    .min(1, "Informe o SKU")
    .max(60, "Máximo de 60 caracteres")
    .regex(/^[A-Za-z0-9._/-]+$/, "Use apenas letras, números, ponto, hífen, barra e underline"),
  barcode: z
    .string()
    .trim()
    .max(64, "Código muito longo")
    .optional()
    .transform((value) => (value ? value : null)),
  categoryId: z.string().optional().nullable(),
  unit: z.enum(["un", "cx", "kg", "g", "l", "ml", "m", "pct"]),
  cost: z.coerce
    .number({ error: "Informe um custo válido" })
    .min(0, "O custo não pode ser negativo")
    .max(10_000_000, "Valor muito alto"),
  price: z.coerce
    .number({ error: "Informe um preço válido" })
    .min(0, "O preço não pode ser negativo")
    .max(10_000_000, "Valor muito alto"),
  minStock: z.coerce
    .number({ error: "Informe o estoque mínimo" })
    .min(0, "O estoque mínimo não pode ser negativo")
    .max(9_999_999, "Valor muito alto"),
  stock: z.coerce
    .number({ error: "Informe a quantidade inicial" })
    .min(0, "A quantidade não pode ser negativa")
    .max(9_999_999, "Valor muito alto")
    .optional(),
  expiryDate: z
    .string()
    .optional()
    .nullable()
    .transform((value) => (value ? value : null)),
  imageUrl: z.string().nullable().optional(),
  gallery: z.array(z.string()).optional(),
});

export type ProductFormValues = z.infer<typeof productSchema>;
export type ProductFormInput = z.input<typeof productSchema>;

export const movementSchema = z
  .object({
    productId: z.string().min(1, "Selecione um produto"),
    type: z.enum(["entrada", "saida", "ajuste", "perda", "devolucao"]),
    quantity: z.coerce
      .number({ error: "Informe a quantidade" })
      .min(0, "A quantidade não pode ser negativa")
      .max(9_999_999, "Quantidade muito alta"),
    reason: z.string().trim().max(240, "Máximo de 240 caracteres").optional(),
    warehouseId: z.string().optional().nullable(),
    unitCost: z.coerce.number().min(0).optional().nullable(),
  })
  .refine((data) => data.type === "ajuste" || data.quantity > 0, {
    message: "Informe uma quantidade maior que zero",
    path: ["quantity"],
  })
  .refine((data) => ["entrada", "saida", "ajuste"].includes(data.type) || !!data.reason?.trim(), {
    message: "Descreva o motivo da perda ou devolução",
    path: ["reason"],
  });

export type MovementFormValues = z.infer<typeof movementSchema>;

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Informe o nome da categoria").max(60, "Máximo de 60 caracteres"),
  color: z.string().trim().optional(),
});

export const warehouseSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome do depósito").max(80, "Máximo de 80 caracteres"),
  city: z.string().trim().max(80, "Máximo de 80 caracteres").optional(),
});

export const settingsSchema = z.object({
  lowStockEmail: z.boolean(),
  lowStockWhatsapp: z.boolean(),
  whatsappNumber: z
    .string()
    .trim()
    .max(20, "Telefone muito longo")
    .optional()
    .transform((value) => value ?? ""),
  alertEmail: z
    .string()
    .trim()
    .min(1, "Informe um e-mail para os alertas")
    .email("E-mail inválido"),
});

export const inviteSchema = z.object({
  email: z.string().trim().min(1, "Informe o e-mail").email("E-mail inválido"),
  role: z.enum(["admin", "operador"]),
});

export const invoiceItemSchema = z.object({
  description: z.string().trim().min(1, "Descreva o item").max(200, "Descrição muito longa"),
  barcode: z.string().trim().max(64).optional().nullable(),
  ncm: z.string().trim().max(20).optional().nullable(),
  quantity: z.coerce.number().min(0.01, "Quantidade inválida").max(9_999_999),
  unit: z.string().trim().max(12).default("UN"),
  unitPrice: z.coerce.number().min(0, "Valor inválido").max(10_000_000),
  total: z.coerce.number().min(0).max(100_000_000),
  productId: z.string().optional().nullable(),
  createNew: z.boolean().optional().default(false),
  price: z.coerce.number().min(0).optional(),
  minStock: z.coerce.number().min(0).optional(),
});

export const invoiceReviewSchema = z.object({
  supplierName: z.string().trim().min(1, "Informe o fornecedor").max(140),
  supplierCnpj: z.string().trim().max(24).optional().nullable(),
  number: z.string().trim().min(1, "Informe o número da nota").max(40),
  issueDate: z.string().optional().nullable(),
  total: z.coerce.number().min(0).max(100_000_000),
  items: z.array(invoiceItemSchema).min(1, "A nota precisa ter pelo menos um item"),
});

export const importFieldSchema = z.enum([
  "name",
  "sku",
  "barcode",
  "quantity",
  "cost",
  "price",
  "category",
  "expiry",
  "unit",
  "minStock",
]);

export const importMappingSchema = z.object({
  name: z.string().min(1, "Mapeie a coluna do nome"),
  sku: z.string().optional(),
  barcode: z.string().optional(),
  quantity: z.string().optional(),
  cost: z.string().optional(),
  price: z.string().optional(),
  category: z.string().optional(),
  expiry: z.string().optional(),
  unit: z.string().optional(),
  minStock: z.string().optional(),
});

export type ImportMapping = z.infer<typeof importMappingSchema>;

export const optionalCnpj = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((value) => (value ? value : null));

export { optionalText };
