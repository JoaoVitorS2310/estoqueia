export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export function isSupabaseConfigured() {
  return Boolean(
    SUPABASE_URL &&
      SUPABASE_ANON_KEY &&
      SUPABASE_URL.startsWith("https://") &&
      !SUPABASE_URL.includes("SEU-PROJETO"),
  );
}

export function isDemoMode() {
  return !isSupabaseConfigured() || process.env.NEXT_PUBLIC_DEMO_MODE === "true";
}

export const APP_URL =
  process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export const DEMO_BANNER = !isSupabaseConfigured();
