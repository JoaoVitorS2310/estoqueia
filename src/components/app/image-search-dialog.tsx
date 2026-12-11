"use client";

import { useEffect, useState } from "react";
import { ExternalLink, ImagePlus, Loader2, Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

type ImageResult = {
  url: string;
  thumbnail: string;
  title: string;
  source: string;
};

export function ImageSearchDialog({
  open,
  onOpenChange,
  initialQuery,
  onSelect,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialQuery: string;
  onSelect: (url: string | null) => void;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<ImageResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [configured, setConfigured] = useState(true);
  const [manualUrl, setManualUrl] = useState("");
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    if (open) {
      setQuery(initialQuery);
      setResults([]);
      setError(null);
      setSearched(false);
      setManualUrl("");
    }
  }, [open, initialQuery]);

  const search = async (event?: React.FormEvent) => {
    event?.preventDefault();
    const term = query.trim();
    if (term.length < 2) {
      setError("Digite o nome do produto para buscar.");
      return;
    }
    setLoading(true);
    setError(null);
    setSearched(true);
    try {
      const response = await fetch(`/api/images/search?q=${encodeURIComponent(`${term} produto`)}`, {
        cache: "no-store",
      });
      const json = (await response.json()) as {
        images?: ImageResult[];
        configured?: boolean;
        error?: string;
      };
      if (!response.ok) throw new Error(json.error ?? "Não foi possível buscar imagens.");
      setConfigured(json.configured !== false);
      setResults(json.images ?? []);
    } catch (searchError) {
      setError(searchError instanceof Error ? searchError.message : "Falha na busca de imagens.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ImagePlus className="size-5 text-brand-600" /> Foto do produto
          </DialogTitle>
          <DialogDescription>
            Busque uma imagem na internet ou cole a URL de uma foto. Você confirma antes de usar.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-4">
          <form onSubmit={search} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Ex.: café torrado 500g"
                className="pl-10"
                aria-label="Termo de busca de imagem"
              />
            </div>
            <Button type="submit" loading={loading}>
              Buscar
            </Button>
          </form>

          {!configured ? (
            <div className="rounded-xl border border-[#f0dfb9] bg-[#fdf7e8] p-3.5 text-[11.5px] leading-relaxed text-[#8a5a12]">
              A busca na internet ainda não está configurada neste ambiente. Configure{" "}
              <code className="font-mono">SERPAPI_KEY</code> ou{" "}
              <code className="font-mono">GOOGLE_CSE_KEY</code> + <code className="font-mono">GOOGLE_CSE_ID</code>{" "}
              para ativar. Enquanto isso, cole uma URL de imagem abaixo ou use o placeholder.
            </div>
          ) : null}

          {error ? (
            <p className="rounded-xl border border-[#f1cec5] bg-[#fdf0ec] px-3.5 py-2.5 text-[12px] text-[#8f3823]">
              {error}
            </p>
          ) : null}

          {loading ? (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {Array.from({ length: 8 }).map((_, index) => (
                <div key={index} className="skeleton aspect-square rounded-xl" />
              ))}
            </div>
          ) : results.length > 0 ? (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {results.map((image) => (
                <button
                  key={image.url}
                  type="button"
                  onClick={() => {
                    onSelect(image.url);
                    onOpenChange(false);
                  }}
                  className="group relative aspect-square overflow-hidden rounded-xl border border-line bg-[#f7f8f4] transition hover:ring-2 hover:ring-brand-500"
                  title={image.title}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={image.thumbnail || image.url}
                    alt={image.title || "Resultado de imagem"}
                    loading="lazy"
                    className="size-full object-cover transition group-hover:scale-105"
                  />
                  <span className="absolute inset-x-0 bottom-0 truncate bg-ink/65 px-1.5 py-1 text-left text-[8px] font-medium text-white">
                    {image.source}
                  </span>
                </button>
              ))}
            </div>
          ) : searched && !loading ? (
            <div className="rounded-xl border border-dashed border-line bg-[#fbfcf8] px-4 py-8 text-center">
              <Sparkles className="mx-auto size-5 text-muted-foreground" />
              <p className="mt-2 text-sm font-semibold text-ink">Nenhuma foto encontrada</p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Tente outro termo, cole uma URL ou siga com o placeholder.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-line bg-[#fbfcf8] px-4 py-8 text-center">
              <ImagePlus className="mx-auto size-5 text-muted-foreground" />
              <p className="mt-2 text-sm font-semibold text-ink">Busque uma foto do produto</p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Use o nome do produto para encontrar opções na internet.
              </p>
            </div>
          )}

          <div className="space-y-1.5 border-t border-line pt-4">
            <label htmlFor="manual-image-url" className="text-[12px] font-semibold text-ink">
              Ou cole a URL de uma imagem
            </label>
            <div className="flex gap-2">
              <Input
                id="manual-image-url"
                value={manualUrl}
                onChange={(event) => setManualUrl(event.target.value)}
                placeholder="https://…/foto.jpg"
                inputMode="url"
              />
              <Button
                type="button"
                variant="outline"
                disabled={!manualUrl.startsWith("http")}
                onClick={() => {
                  onSelect(manualUrl.trim());
                  onOpenChange(false);
                }}
              >
                Usar
              </Button>
            </div>
            <p className="flex items-center gap-1 text-[10px] text-muted-foreground">
              <ExternalLink className="size-3" /> A imagem externa é exibida a partir da URL informada.
            </p>
          </div>
        </DialogBody>
        <DialogFooter>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              onSelect(null);
              onOpenChange(false);
            }}
          >
            Usar placeholder
          </Button>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ImageSearchLoading() {
  return <Loader2 className="size-4 animate-spin" />;
}
