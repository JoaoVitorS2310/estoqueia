export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const ACCEPTED_INVOICE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
  "application/pdf",
];
export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function validateInvoiceFile(file: File): string | null {
  if (file.size > MAX_UPLOAD_BYTES) {
    return "O arquivo tem mais de 10 MB. Tire uma foto menor ou envie apenas o PDF da nota.";
  }
  if (file.type && !ACCEPTED_INVOICE_TYPES.includes(file.type)) {
    return "Formato não aceito. Envie uma foto (JPG, PNG, WebP) ou o PDF da nota fiscal.";
  }
  if (!file.type) return "Não foi possível identificar o formato do arquivo.";
  return null;
}

export function validateImageFile(file: File): string | null {
  if (file.size > MAX_UPLOAD_BYTES) return "A imagem tem mais de 10 MB. Escolha um arquivo menor.";
  if (file.type && !ACCEPTED_IMAGE_TYPES.includes(file.type)) {
    return "Envie uma imagem JPG, PNG ou WebP.";
  }
  return null;
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Não foi possível ler o arquivo."));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Não foi possível processar a imagem."));
    image.src = src;
  });
}

/**
 * Reduz uma imagem no cliente antes do upload — importante no celular,
 * onde fotos de câmera chegam com 4–12 MB.
 */
export async function compressImageFile(
  file: File,
  options: { maxSize?: number; quality?: number } = {},
): Promise<File> {
  const { maxSize = 1600, quality = 0.82 } = options;
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;

  try {
    const dataUrl = await readFileAsDataUrl(file);
    const image = await loadImage(dataUrl);
    const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
    const width = Math.round(image.width * scale);
    const height = Math.round(image.height * scale);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(image, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality),
    );
    if (!blob) return file;
    if (blob.size >= file.size && scale === 1) return file;

    const baseName = file.name.replace(/\.[^.]+$/, "") || "foto";
    return new File([blob], `${baseName}.jpg`, {
      type: "image/jpeg",
      lastModified: Date.now(),
    });
  } catch {
    return file;
  }
}

/** Para o modo demonstração: guarda uma prévia leve no localStorage. */
export async function fileToPreviewDataUrl(file: File): Promise<string | null> {
  if (file.type === "application/pdf") return null;
  const compressed = await compressImageFile(file, { maxSize: 1200, quality: 0.72 });
  if (compressed.size > 1_600_000) return null;
  return readFileAsDataUrl(compressed);
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
