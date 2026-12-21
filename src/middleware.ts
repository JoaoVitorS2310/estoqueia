import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isSupabaseConfigured, SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/env";

const PROTECTED = [
  "/dashboard",
  "/central",
  "/produtos",
  "/movimentacoes",
  "/clientes",
  "/importar",
  "/notas",
  "/configuracoes",
  "/equipe",
];

const AUTH_PAGES = ["/login", "/cadastro"];

// O `notFound()` de uma página dinâmica com streaming pode registrar o corpo
// de 404 mas manter o status HTTP 200. Validar aqui garante o status correto.
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DETAIL_ROUTE_RE = /^\/(produtos|notas)\/([^/]+)\/?$/;
const RESERVED_DETAIL_IDS = new Set(["novo", "nova"]);

function hasInvalidDetailId(pathname: string) {
  const match = DETAIL_ROUTE_RE.exec(pathname);
  if (!match) return false;
  const raw = match[2];
  if (RESERVED_DETAIL_IDS.has(raw)) return false;
  try {
    return !UUID_RE.test(decodeURIComponent(raw));
  } catch {
    return true;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (hasInvalidDetailId(pathname)) {
    const notFound = NextResponse.rewrite(new URL("/_not-found", request.url), {
      status: 404,
    });
    notFound.headers.set("Cache-Control", "no-store");
    return notFound;
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { search } = request.nextUrl;
  const isProtected = PROTECTED.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
  const isAuthPage = AUTH_PAGES.includes(pathname);

  if (isProtected && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }

  if (isAuthPage && user) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icons/|sw.js|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)",
  ],
};
