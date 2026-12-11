import { NextResponse } from "next/server";
import { getServerUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

const buckets = new Map<string, number[]>();

function pruneBuckets(now: number) {
  if (buckets.size < 2_000) return;
  for (const [key, timestamps] of buckets) {
    const alive = timestamps.filter((time) => now - time < 3_600_000);
    if (alive.length === 0) buckets.delete(key);
    else buckets.set(key, alive);
  }
}

export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  pruneBuckets(now);
  const timestamps = (buckets.get(key) ?? []).filter((time) => now - time < windowMs);
  if (timestamps.length >= limit) {
    buckets.set(key, timestamps);
    return false;
  }
  timestamps.push(now);
  buckets.set(key, timestamps);
  return true;
}

export function oversized(request: Request, maxBytes: number) {
  const raw = request.headers.get("content-length");
  if (!raw) return false;
  const length = Number(raw);
  return Number.isFinite(length) && length > maxBytes;
}

export function clientIp(request: Request) {
  // Na Vercel, x-real-ip é definido pela plataforma; x-forwarded-for pode ser
  // complementado pelo cliente, então só é usado como último recurso.
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() ?? "unknown";
  return "unknown";
}

export async function guardApi(request: Request, scope: string) {
  const ip = clientIp(request);
  const configured = isSupabaseConfigured();

  if (configured) {
    const user = await getServerUser();
    if (!user) {
      return {
        response: NextResponse.json(
          { error: "Sua sessão expirou. Entre novamente para continuar." },
          { status: 401 },
        ),
        user: null,
        ip,
      };
    }
    if (!rateLimit(`${scope}:${user.id}`, 30, 60 * 60 * 1000)) {
      return {
        response: NextResponse.json(
          { error: "Muitas solicitações em pouco tempo. Aguarde alguns minutos." },
          { status: 429 },
        ),
        user,
        ip,
      };
    }
    return { response: null, user, ip };
  }

  if (!rateLimit(`${scope}:${ip}`, 20, 60 * 60 * 1000)) {
    return {
      response: NextResponse.json(
        { error: "Muitas solicitações em pouco tempo. Aguarde alguns minutos." },
        { status: 429 },
      ),
      user: null,
      ip,
    };
  }

  return { response: null, user: null, ip };
}

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}
