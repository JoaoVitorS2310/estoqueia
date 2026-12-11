import { NextResponse } from "next/server";
import { guardApi, jsonError } from "@/lib/api/guard";
import { assertAiInput, isAiScopeError } from "@/lib/ai/guard";

export const runtime = "nodejs";

type ImageResult = {
  url: string;
  thumbnail: string;
  title: string;
  source: string;
};

const cache = new Map<string, { at: number; images: ImageResult[] }>();
const CACHE_MS = 10 * 60 * 1000;

function cleanUrl(value: unknown) {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

async function searchSerpApi(query: string, key: string) {
  const url = new URL("https://serpapi.com/search.json");
  url.searchParams.set("engine", "google_images");
  url.searchParams.set("q", query);
  url.searchParams.set("api_key", key);
  url.searchParams.set("num", "10");
  url.searchParams.set("safe", "active");
  url.searchParams.set("hl", "pt-br");
  url.searchParams.set("gl", "br");

  const response = await fetch(url, { signal: AbortSignal.timeout(12_000), cache: "no-store" });
  if (!response.ok) throw new Error("O provedor de imagens não respondeu.");
  const json = (await response.json()) as {
    images_results?: Array<{ original?: string; thumbnail?: string; title?: string; source?: string }>;
  };
  return (json.images_results ?? [])
    .map((item) => ({
      url: cleanUrl(item.original),
      thumbnail: cleanUrl(item.thumbnail) ?? cleanUrl(item.original),
      title: String(item.title ?? "Produto"),
      source: String(item.source ?? "Google Imagens"),
    }))
    .filter((item): item is ImageResult => Boolean(item.url && item.thumbnail))
    .slice(0, 9);
}

async function searchGoogleCse(query: string, key: string, cx: string) {
  const url = new URL("https://www.googleapis.com/customsearch/v1");
  url.searchParams.set("key", key);
  url.searchParams.set("cx", cx);
  url.searchParams.set("q", query);
  url.searchParams.set("searchType", "image");
  url.searchParams.set("num", "9");
  url.searchParams.set("safe", "active");
  url.searchParams.set("hl", "pt-BR");
  url.searchParams.set("gl", "br");

  const response = await fetch(url, { signal: AbortSignal.timeout(12_000), cache: "no-store" });
  if (!response.ok) throw new Error("O provedor de imagens não respondeu.");
  const json = (await response.json()) as {
    items?: Array<{ link?: string; image?: { thumbnailLink?: string }; title?: string; displayLink?: string }>;
  };
  return (json.items ?? [])
    .map((item) => ({
      url: cleanUrl(item.link),
      thumbnail: cleanUrl(item.image?.thumbnailLink) ?? cleanUrl(item.link),
      title: String(item.title ?? "Produto"),
      source: String(item.displayLink ?? "Google Imagens"),
    }))
    .filter((item): item is ImageResult => Boolean(item.url && item.thumbnail))
    .slice(0, 9);
}

export async function GET(request: Request) {
  const guard = await guardApi(request, "image-search");
  if (guard.response) return guard.response;

  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") ?? "").trim().slice(0, 120);
  if (query.length < 2) return jsonError("Informe o nome do produto para buscar.", 400);
  try {
    assertAiInput(query);
  } catch (error) {
    if (isAiScopeError(error)) return jsonError("Termo de busca inválido.", 400);
    return jsonError("Não foi possível processar a busca.", 400);
  }

  const serpKey = process.env.SERPAPI_KEY;
  const googleKey = process.env.GOOGLE_CSE_KEY;
  const googleCx = process.env.GOOGLE_CSE_ID;
  const bingKey = process.env.BING_IMAGE_SEARCH_KEY;

  if (!serpKey && !(googleKey && googleCx) && !bingKey) {
    return NextResponse.json({ images: [], configured: false });
  }

  const cacheKey = query.toLowerCase();
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.at < CACHE_MS) {
    return NextResponse.json({ images: cached.images, configured: true, cached: true });
  }

  try {
    let images: ImageResult[] = [];
    if (serpKey) {
      images = await searchSerpApi(query, serpKey);
    } else if (googleKey && googleCx) {
      images = await searchGoogleCse(query, googleKey, googleCx);
    }

    if (!images.length && bingKey) {
      const url = new URL("https://api.bing.microsoft.com/v7.0/images/search");
      url.searchParams.set("q", query);
      url.searchParams.set("count", "9");
      url.searchParams.set("safeSearch", "Moderate");
      url.searchParams.set("mkt", "pt-BR");
      const response = await fetch(url, {
        headers: { "Ocp-Apim-Subscription-Key": bingKey },
        signal: AbortSignal.timeout(12_000),
        cache: "no-store",
      });
      if (response.ok) {
        const json = (await response.json()) as {
          value?: Array<{ contentUrl?: string; thumbnailUrl?: string; name?: string; hostPageDisplayUrl?: string }>;
        };
        images = (json.value ?? [])
          .map((item) => ({
            url: cleanUrl(item.contentUrl),
            thumbnail: cleanUrl(item.thumbnailUrl) ?? cleanUrl(item.contentUrl),
            title: String(item.name ?? "Produto"),
            source: String(item.hostPageDisplayUrl ?? "Bing Imagens"),
          }))
          .filter((item): item is ImageResult => Boolean(item.url && item.thumbnail))
          .slice(0, 9);
      }
    }

    cache.set(cacheKey, { at: Date.now(), images });
    return NextResponse.json({ images, configured: true });
  } catch {
    return NextResponse.json(
      { images: [], configured: true, error: "A busca de imagens falhou. Tente novamente." },
      { status: 502 },
    );
  }
}
