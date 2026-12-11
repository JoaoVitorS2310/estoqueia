import { formatCurrency, formatDate } from "@/lib/utils";
import { downloadBlob } from "@/lib/files";

export type CsvColumn<T> = { header: string; value: (row: T) => string | number | null | undefined };

function escapeCsv(value: string | number | null | undefined) {
  const text = value === null || value === undefined ? "" : String(value);
  // Neutraliza injeção de fórmula (=, +, -, @) sem corromper números.
  const safe =
    typeof value !== "number" && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  if (/[;"\n\r]/.test(safe)) return `"${safe.replace(/"/g, '""')}"`;
  return safe;
}

export function buildCsv<T>(columns: CsvColumn<T>[], rows: T[]) {
  const head = columns.map((column) => escapeCsv(column.header)).join(";");
  const body = rows
    .map((row) => columns.map((column) => escapeCsv(column.value(row))).join(";"))
    .join("\r\n");
  return `${head}\r\n${body}`;
}

export function downloadCsv<T>(filename: string, columns: CsvColumn<T>[], rows: T[]) {
  const csv = `\uFEFF${buildCsv(columns, rows)}`;
  downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8" }), filename);
}

export type PdfColumn = {
  header: string;
  width: number;
  align?: "left" | "right";
};

export type PdfOptions = {
  title: string;
  subtitle?: string;
  company: string;
  summary?: Array<{ label: string; value: string }>;
  columns: PdfColumn[];
  rows: string[][];
  filename: string;
  note?: string;
};

const BRAND: [number, number, number] = [14, 124, 102];
const INK: [number, number, number] = [11, 31, 28];
const MUTED: [number, number, number] = [101, 114, 107];
const LINE: [number, number, number] = [227, 231, 223];

export async function downloadPdfReport(options: PdfOptions) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 16;
  let y = 0;

  const drawHeader = () => {
    doc.setFillColor(...BRAND);
    doc.rect(0, 0, pageWidth, 30, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(17);
    doc.text("estoqueia.", margin, 14);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(options.company, margin, 21);
    doc.text(
      new Intl.DateTimeFormat("pt-BR", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      }).format(new Date()),
      pageWidth - margin,
      14,
      { align: "right" },
    );
    doc.text("Relatório gerado pelo Estoqueia", pageWidth - margin, 21, { align: "right" });
    y = 42;
  };

  const drawFooter = () => {
    doc.setDrawColor(...LINE);
    doc.line(margin, pageHeight - 16, pageWidth - margin, pageHeight - 16);
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text("Estoqueia · gestão de estoque", margin, pageHeight - 11);
    doc.text(
      `Página ${doc.getNumberOfPages()}`,
      pageWidth - margin,
      pageHeight - 11,
      { align: "right" },
    );
  };

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 24) {
      drawFooter();
      doc.addPage();
      drawHeader();
    }
  };

  drawHeader();

  doc.setTextColor(...INK);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(options.title, margin, y);
  y += 6;

  if (options.subtitle) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(...MUTED);
    doc.text(options.subtitle, margin, y);
    y += 7;
  } else {
    y += 2;
  }

  if (options.summary?.length) {
    const boxWidth = (pageWidth - margin * 2 - 4 * (options.summary.length - 1)) / options.summary.length;
    const boxHeight = 18;
    ensureSpace(boxHeight + 4);
    options.summary.forEach((item, index) => {
      const x = margin + index * (boxWidth + 4);
      doc.setFillColor(246, 247, 243);
      doc.setDrawColor(...LINE);
      doc.roundedRect(x, y, boxWidth, boxHeight, 2, 2, "FD");
      doc.setFontSize(7.5);
      doc.setTextColor(...MUTED);
      doc.text(item.label.toUpperCase(), x + 3, y + 6);
      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...INK);
      doc.text(item.value, x + 3, y + 13.5);
      doc.setFont("helvetica", "normal");
    });
    y += boxHeight + 8;
  }

  const totalWidth = options.columns.reduce((sum, c) => sum + c.width, 0);
  const scale = (pageWidth - margin * 2) / totalWidth;
  const colWidths = options.columns.map((c) => c.width * scale);

  const drawTableHeader = () => {
    ensureSpace(12);
    doc.setFillColor(238, 241, 234);
    doc.rect(margin, y - 4, pageWidth - margin * 2, 8, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.6);
    doc.setTextColor(...MUTED);
    let x = margin;
    options.columns.forEach((column, index) => {
      const align = column.align === "right" ? "right" : "left";
      const textX = align === "right" ? x + colWidths[index] - 2 : x + 2;
      doc.text(column.header.toUpperCase(), textX, y + 1.2, { align });
      x += colWidths[index];
    });
    y += 8;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...INK);
    doc.setFontSize(8.4);
  };

  drawTableHeader();

  for (const row of options.rows) {
    ensureSpace(9);
    let x = margin;
    let maxLines = 1;
    const prepared = row.map((cell, index) => {
      const wrapped = doc.splitTextToSize(String(cell ?? ""), colWidths[index] - 4);
      maxLines = Math.max(maxLines, wrapped.length);
      return wrapped;
    });

    row.forEach((_, index) => {
      const align = options.columns[index]?.align === "right" ? "right" : "left";
      const textX = align === "right" ? x + colWidths[index] - 2 : x + 2;
      doc.text(prepared[index], textX, y, { align });
      x += colWidths[index];
    });

    y += 4.6 * maxLines + 2.4;
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.15);
    doc.line(margin, y - 2, pageWidth - margin, y - 2);
  }

  if (!options.rows.length) {
    ensureSpace(12);
    doc.setTextColor(...MUTED);
    doc.setFontSize(9);
    doc.text("Nenhum registro encontrado para os filtros selecionados.", margin, y + 4);
    y += 12;
  }

  if (options.note) {
    ensureSpace(16);
    doc.setTextColor(...MUTED);
    doc.setFontSize(8);
    const note = doc.splitTextToSize(options.note, pageWidth - margin * 2);
    doc.text(note, margin, y + 6);
  }

  drawFooter();
  doc.save(options.filename);
}

export function reportFilename(base: string) {
  const date = new Date().toISOString().slice(0, 10);
  return `${base}-${date}`;
}

export function productReportSummary(products: Array<{ stock: number; cost: number; minStock: number }>) {
  return {
    totalItems: products.reduce((sum, p) => sum + p.stock, 0),
    totalValue: products.reduce((sum, p) => sum + p.stock * p.cost, 0),
    lowStock: products.filter((p) => p.stock <= p.minStock).length,
  };
}

export const csvHelpers = { formatCurrency, formatDate };
