import Papa from "papaparse";
import { normalizeText, parseDateFlexible, toNumber } from "@/lib/utils";
import { parseUnit } from "@/lib/constants";
import type { ImportMapping } from "@/lib/validations";
import type { ImportField, ImportValidation, Product } from "@/lib/types";

export type ParsedTable = {
  columns: string[];
  rows: Record<string, unknown>[];
  source: string;
  fileName?: string;
};

export const IMPORT_FIELDS: Array<{
  field: ImportField;
  label: string;
  required?: boolean;
  hint: string;
  aliases: string[];
}> = [
  {
    field: "name",
    label: "Nome do produto",
    required: true,
    hint: "Descrição como aparece na sua planilha",
    aliases: ["nome", "produto", "descricao", "descricao do produto", "item", "mercadoria", "name", "product"],
  },
  {
    field: "sku",
    label: "SKU / código interno",
    hint: "Se ficar vazio, o SKU é gerado automaticamente",
    aliases: ["sku", "codigo", "codigo interno", "cod", "referencia", "ref", "codigo do produto"],
  },
  {
    field: "barcode",
    label: "Código de barras",
    hint: "EAN, UPC ou código do fornecedor",
    aliases: ["barcode", "ean", "codigo de barras", "codigo de barra", "cod barras", "gtin", "upc"],
  },
  {
    field: "quantity",
    label: "Quantidade em estoque",
    hint: "Saldo atual do produto",
    aliases: ["quantidade", "qtd", "qtde", "estoque", "saldo", "quantidade em estoque", "qty", "quantity"],
  },
  {
    field: "cost",
    label: "Custo unitário",
    hint: "Valor de compra por unidade",
    aliases: ["custo", "custo unitario", "valor de custo", "preco de custo", "cost", "valor compra"],
  },
  {
    field: "price",
    label: "Preço de venda",
    hint: "Valor de venda ao cliente",
    aliases: ["preco", "preco de venda", "valor de venda", "venda", "price", "valor"],
  },
  {
    field: "category",
    label: "Categoria",
    hint: "Categorias novas são criadas automaticamente",
    aliases: ["categoria", "grupo", "familia", "tipo", "category", "secao"],
  },
  {
    field: "expiry",
    label: "Validade",
    hint: "Data no formato dd/mm/aaaa ou aaaa-mm-dd",
    aliases: ["validade", "data de validade", "vencimento", "expira", "expiry", "validade do produto"],
  },
  {
    field: "unit",
    label: "Unidade",
    hint: "UN, CX, KG, G, L, ML, M, PCT",
    aliases: ["unidade", "un", "medida", "unidade de medida", "unit", "embalagem"],
  },
  {
    field: "minStock",
    label: "Estoque mínimo",
    hint: "Usado para os alertas de reposição",
    aliases: ["minimo", "estoque minimo", "min", "min stock", "ponto de pedido", "minstock"],
  },
];

const EMPTY_MAPPING: ImportMapping = {
  name: "",
  sku: "",
  barcode: "",
  quantity: "",
  cost: "",
  price: "",
  category: "",
  expiry: "",
  unit: "",
  minStock: "",
};

export function emptyMapping(): ImportMapping {
  return { ...EMPTY_MAPPING };
}

function headerKey(value: string) {
  return normalizeText(value).replace(/[^a-z0-9]+/g, " ").trim();
}

export function detectMapping(columns: string[]): ImportMapping {
  const mapping = emptyMapping();
  const used = new Set<string>();

  for (const field of IMPORT_FIELDS) {
    const match = columns.find((column) => {
      if (used.has(column)) return false;
      const key = headerKey(column);
      return field.aliases.some((alias) => headerKey(alias) === key);
    });
    if (match) {
      mapping[field.field] = match;
      used.add(match);
    }
  }

  if (!mapping.name) {
    const guess = columns.find((column) => /nome|produto|descri|item/i.test(column));
    if (guess) mapping.name = guess;
  }

  return mapping;
}

export function parseCsv(text: string): ParsedTable {
  const parsed = Papa.parse<Record<string, unknown>>(text.replace(/^\uFEFF/, ""), {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (header) => header.trim(),
  });

  if (parsed.errors.length && !parsed.data.length) {
    throw new Error("Não foi possível interpretar o CSV. Verifique se a primeira linha tem os títulos das colunas.");
  }

  const columns = (parsed.meta.fields ?? []).map((field) => String(field).trim()).filter(Boolean);
  const rows = parsed.data.filter((row) =>
    Object.values(row).some((value) => String(value ?? "").trim().length > 0),
  );

  return { columns, rows, source: "CSV" };
}

function normalizeJsonRows(value: unknown): Record<string, unknown>[] {
  if (Array.isArray(value)) {
    return value.filter((item): item is Record<string, unknown> => typeof item === "object" && item !== null);
  }
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    for (const key of ["items", "products", "produtos", "data", "rows", "estoque"]) {
      if (Array.isArray(record[key])) return normalizeJsonRows(record[key]);
    }
  }
  return [];
}

export function parseJson(text: string): ParsedTable {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error("O arquivo JSON não é válido.");
  }
  const rows = normalizeJsonRows(json);
  if (!rows.length) {
    throw new Error("O JSON precisa ser uma lista de produtos ou ter uma chave items, products, data ou rows.");
  }
  const columns = Array.from(new Set(rows.flatMap((row) => Object.keys(row))));
  return { columns, rows, source: "JSON" };
}

const MAX_IMPORT_BYTES = 8 * 1024 * 1024;
const MAX_IMPORT_ROWS = 5000;

function guardRows(table: ParsedTable): ParsedTable {
  if (table.rows.length > MAX_IMPORT_ROWS) {
    throw new Error(
      `A planilha tem ${table.rows.length.toLocaleString("pt-BR")} linhas. Envie até ${MAX_IMPORT_ROWS.toLocaleString("pt-BR")} por importação.`,
    );
  }
  return table;
}

export async function parseFile(file: File): Promise<ParsedTable> {
  if (file.size > MAX_IMPORT_BYTES) {
    throw new Error(
      `O arquivo tem ${(file.size / 1024 / 1024).toFixed(1)} MB. Envie no máximo ${MAX_IMPORT_BYTES / 1024 / 1024} MB por importação.`,
    );
  }
  const name = file.name.toLowerCase();
  if (name.endsWith(".json") || file.type === "application/json") {
    return guardRows({ ...parseJson(await file.text()), fileName: file.name });
  }
  if (name.endsWith(".csv") || name.endsWith(".txt") || file.type === "text/csv") {
    return guardRows({ ...parseCsv(await file.text()), fileName: file.name });
  }
  if (name.endsWith(".xlsx") || name.endsWith(".xls") || /spreadsheet/.test(file.type)) {
    const XLSX = await import("xlsx");
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: "array", cellDates: true });
    const sheetName = workbook.SheetNames[0];
    if (!sheetName) throw new Error("A planilha não tem nenhuma aba com dados.");
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
      defval: "",
      raw: true,
    });
    if (!rows.length) throw new Error("A planilha está vazia ou sem linhas de dados.");
    const columns = Array.from(new Set(rows.flatMap((row) => Object.keys(row))));
    return guardRows({ columns, rows, source: "Excel", fileName: file.name });
  }
  throw new Error("Formato não reconhecido. Envie CSV, XLSX, XLS ou JSON.");
}

const KEY_FIELDS: ImportField[] = ["name", "sku", "barcode", "quantity", "cost", "price", "minStock"];

function readValue(row: Record<string, unknown>, column: string | undefined) {
  if (!column) return "";
  const value = row[column];
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).trim();
}

export function buildValidations(
  rows: Record<string, unknown>[],
  mapping: ImportMapping,
  products: Product[],
): ImportValidation[] {
  const existing = new Map<string, string>();
  products
    .filter((product) => !product.deletedAt)
    .forEach((product) => {
      if (product.sku) existing.set(`sku:${normalizeText(product.sku)}`, product.name);
      if (product.barcode) existing.set(`barcode:${product.barcode.replace(/\D+/g, "")}`, product.name);
      existing.set(`name:${normalizeText(product.name)}`, product.name);
    });

  const seen = new Map<string, number>();

  return rows.map((row, index) => {
    const values: Partial<Record<ImportField, string>> = {};
    for (const field of IMPORT_FIELDS) {
      values[field.field] = readValue(row, mapping[field.field]);
    }

    const errors: string[] = [];
    const warnings: string[] = [];

    const name = values.name ?? "";
    if (name.length < 2) errors.push("Nome do produto vazio ou muito curto.");
    if (name.length > 140) errors.push("Nome do produto passa de 140 caracteres.");

    const skuRaw = values.sku ?? "";
    if (skuRaw && !/^[A-Za-z0-9._/-]+$/.test(skuRaw)) {
      warnings.push("O SKU tem caracteres especiais; vamos normalizar no cadastro.");
    }

    const barcodeRaw = values.barcode ?? "";
    const barcodeDigits = barcodeRaw.replace(/\D+/g, "");
    if (barcodeRaw && barcodeDigits.length < 8) {
      warnings.push("Código de barras com menos de 8 dígitos.");
    }

    const quantityRaw = values.quantity ?? "";
    const quantity = toNumber(quantityRaw);
    if (!quantityRaw.trim()) {
      warnings.push("Sem quantidade informada: entra com saldo zero.");
    } else if (quantity < 0) {
      errors.push("Quantidade não pode ser negativa.");
    }

    const costRaw = values.cost ?? "";
    const cost = toNumber(costRaw);
    if (costRaw.trim() && cost < 0) errors.push("Custo não pode ser negativo.");

    const priceRaw = values.price ?? "";
    const price = toNumber(priceRaw);
    if (!priceRaw.trim()) warnings.push("Sem preço de venda: será sugerido 1,6× o custo.");
    else if (price < 0) errors.push("Preço não pode ser negativo.");

    const minStockRaw = values.minStock ?? "";
    const minStock = toNumber(minStockRaw);
    if (minStockRaw.trim() && minStock < 0) errors.push("Estoque mínimo não pode ser negativo.");
    const expiry = parseDateFlexible(values.expiry);
    if ((values.expiry ?? "").trim() && !expiry) {
      warnings.push(`Validade “${values.expiry}” não reconhecida; o campo fica vazio.`);
    }

    // Considera todas as chaves disponíveis da linha (SKU, EAN com 8+ dígitos e
    // nome normalizado). Basta uma delas existir para a linha ser duplicada.
    const duplicateKeys: string[] = [];
    if (skuRaw) duplicateKeys.push(`sku:${normalizeText(skuRaw)}`);
    if (barcodeDigits.length >= 8) duplicateKeys.push(`barcode:${barcodeDigits}`);
    if (name) duplicateKeys.push(`name:${normalizeText(name)}`);

    let duplicateKey: string | null = duplicateKeys[0] ?? null;
    let duplicateOf: "existing" | "file" | null = null;
    const existingKey = duplicateKeys.find((key) => existing.has(key));
    if (existingKey) {
      duplicateOf = "existing";
      duplicateKey = existingKey;
    } else {
      const fileKey = duplicateKeys.find((key) => seen.has(key));
      if (fileKey) {
        duplicateOf = "file";
        duplicateKey = fileKey;
      }
    }
    for (const key of duplicateKeys) {
      seen.set(key, index);
    }

    return {
      index,
      data: {
        name: name.slice(0, 140),
        sku: skuRaw,
        barcode: barcodeDigits || null,
        quantity,
        cost,
        price: price || Number((cost * 1.6).toFixed(2)),
        category: values.category?.trim() || null,
        expiry,
        unit: parseUnit(values.unit),
        minStock,
      },
      errors,
      warnings,
      duplicateKey,
      duplicateOf,
    };
  });
}

export function duplicateCount(validations: ImportValidation[]) {
  return validations.filter((row) => !row.errors.length && row.duplicateOf).length;
}

export function sampleRows(): Record<string, unknown>[] {
  return [
    {
      Nome: "Café Torrado e Moído 500g",
      SKU: "CAF-500",
      "Código de barras": "7896005801234",
      Quantidade: "24",
      Custo: "18,90",
      "Preço de venda": "29,90",
      Categoria: "Bebidas",
      Unidade: "UN",
      "Estoque mínimo": "6",
      Validade: "2027-03-30",
    },
    {
      Nome: "Luvas de Látex M (caixa 100)",
      SKU: "LUV-M-100",
      "Código de barras": "7891234567890",
      Quantidade: "8",
      Custo: "23,50",
      "Preço de venda": "38,00",
      Categoria: "EPI",
      Unidade: "CX",
      "Estoque mínimo": "4",
      Validade: "",
    },
    {
      Nome: "Detergente Neutro 5L",
      SKU: "DET-5L",
      "Código de barras": "7899876543210",
      Quantidade: "12",
      Custo: "11,20",
      "Preço de venda": "19,90",
      Categoria: "Limpeza",
      Unidade: "UN",
      "Estoque mínimo": "5",
      Validade: "2028-01-15",
    },
    {
      Nome: "Papel A4 75g (resma)",
      SKU: "PAP-A4-75",
      "Código de barras": "7895554443332",
      Quantidade: "40",
      Custo: "21,00",
      "Preço de venda": "29,90",
      Categoria: "Papelaria",
      Unidade: "PCT",
      "Estoque mínimo": "10",
      Validade: "",
    },
    {
      Nome: "Cabo HDMI 2m",
      SKU: "CAB-HDMI-2",
      "Código de barras": "7890001112223",
      Quantidade: "0",
      Custo: "14,50",
      "Preço de venda": "39,90",
      Categoria: "Informática",
      Unidade: "UN",
      "Estoque mínimo": "3",
      Validade: "",
    },
    {
      Nome: "Álcool em Gel 70% 500ml",
      SKU: "ALC-70-500",
      "Código de barras": "7893216549870",
      Quantidade: "18",
      Custo: "8,40",
      "Preço de venda": "14,90",
      Categoria: "Limpeza",
      Unidade: "UN",
      "Estoque mínimo": "6",
      Validade: "2027-11-20",
    },
  ];
}

export const TEMPLATE_CSV = [
  "nome;sku;codigo_de_barras;quantidade;custo;preco;categoria;unidade;estoque_minimo;validade",
  "Café Torrado e Moído 500g;CAF-500;7896005801234;24;18,90;29,90;Bebidas;UN;6;2027-03-30",
  "Luvas de Látex M (caixa 100);LUV-M-100;7891234567890;8;23,50;38,00;EPI;CX;4;",
].join("\r\n");
