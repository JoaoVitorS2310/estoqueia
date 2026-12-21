"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowLeftRight,
  Bell,
  Boxes,
  ChevronDown,
  CircleHelp,
  FileUp,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Menu,
  Package,
  ReceiptText,
  ScanBarcode,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { Logo, LogoMark } from "@/components/brand/logo";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet } from "@/components/ui/sheet";
import { useApp, useAppData } from "@/components/providers/app-provider";
import { signOut } from "@/lib/auth";
import { cn } from "@/lib/utils";

const NAV = [
  {
    label: "Visão geral",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/central", label: "Central", icon: LayoutGrid },
    ],
  },
  {
    label: "Estoque",
    items: [
      { href: "/produtos", label: "Produtos", icon: Package },
      { href: "/movimentacoes", label: "Movimentações", icon: ArrowLeftRight },
      { href: "/clientes", label: "Clientes", icon: Users },
      { href: "/clientes/devedores", label: "Devedores / Fiado", icon: Wallet },
      { href: "/notas", label: "Notas fiscais", icon: ReceiptText },
    ],
  },
  {
    label: "Entradas",
    items: [
      { href: "/importar", label: "Importar estoque", icon: FileUp },
      { href: "/notas/nova", label: "Nova nota por foto", icon: ScanBarcode, highlight: true },
    ],
  },
  {
    label: "Gestão",
    items: [
      { href: "/equipe", label: "Equipe", icon: Users, adminOnly: true },
      { href: "/configuracoes", label: "Configurações", icon: Settings },
    ],
  },
] as const;

const MOBILE_NAV = [
  { href: "/dashboard", label: "Início", icon: LayoutDashboard },
  { href: "/produtos", label: "Produtos", icon: Package },
  { href: "/movimentacoes", label: "Movimentos", icon: ArrowLeftRight },
  { href: "/notas", label: "Notas", icon: ReceiptText },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const data = useAppData();
  const { mode } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [moreOpen, setMoreOpen] = useState(false);

  const isAdmin = data.user.role === "admin";
  const lowStock = data.products.filter((product) => product.stock <= product.minStock).length;
  const companyInitials = data.company.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  const handleSignOut = async () => {
    await signOut();
    router.replace("/login");
    router.refresh();
  };

  const navLink = (
    href: string,
    label: string,
    Icon: React.ComponentType<{ className?: string }>,
    highlight?: boolean,
  ) => {
    const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`));
    return (
      <Link
        key={href}
        href={href}
        className={cn(
          "group flex h-10 items-center gap-2.5 rounded-xl px-3 text-[13px] font-semibold transition-all",
          active
            ? "bg-brand-50 text-brand-800 shadow-[inset_2px_0_0_0_#0e7c66]"
            : "text-[#4d5b54] hover:bg-[#f3f6ef] hover:text-ink",
        )}
        aria-current={active ? "page" : undefined}
      >
        <Icon className={cn("size-[17px]", active ? "text-brand-600" : "text-[#87938b] group-hover:text-ink")} />
        <span className="flex-1">{label}</span>
        {highlight ? (
          <span className="rounded-full bg-lime px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-ink">
            IA
          </span>
        ) : null}
        {active ? <span className="size-1.5 rounded-full bg-lime-dark" /> : null}
      </Link>
    );
  };

  return (
    <div className="min-h-dvh bg-sand">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[258px] flex-col border-r border-line bg-white lg:flex">
        <div className="flex h-16 items-center px-5">
          <Link href="/dashboard" aria-label="Estoqueia, ir para o dashboard">
            <Logo />
          </Link>
        </div>

        <div className="mx-4 mb-2 flex items-center gap-2.5 rounded-xl border border-line bg-[#fbfcf8] p-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-ink text-[11px] font-bold text-lime">
            {companyInitials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] font-bold text-ink">{data.company.name}</p>
            <p className="text-[10px] font-medium text-muted-foreground">
              {data.user.role === "admin" ? "Administrador" : "Operador"}
            </p>
          </div>
          {mode === "demo" ? (
            <span className="rounded-full bg-[#f1f4ed] px-1.5 py-0.5 text-[8px] font-extrabold uppercase tracking-wide text-muted-foreground">
              Demo
            </span>
          ) : null}
        </div>

        <nav className="scroll-thin flex-1 overflow-y-auto px-3 pb-4 pt-2" aria-label="Navegação principal">
          {NAV.map((group) => {
            const items = group.items.filter((item) => !("adminOnly" in item && item.adminOnly) || isAdmin);
            if (!items.length) return null;
            return (
              <div key={group.label} className="mb-4">
                <p className="mb-1.5 px-3 text-[9px] font-extrabold uppercase tracking-[0.13em] text-muted-foreground">
                  {group.label}
                </p>
                <div className="space-y-0.5">
                  {items.map((item) =>
                    navLink(item.href, item.label, item.icon, "highlight" in item ? Boolean(item.highlight) : false),
                  )}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="mx-3 mb-3 overflow-hidden rounded-2xl border border-[#d9e5cf] bg-[#eff7e5] p-3.5">
          <div className="flex items-center gap-2">
            <span className="grid size-7 place-items-center rounded-lg bg-ink text-lime">
              <ScanBarcode className="size-4" />
            </span>
            <p className="text-[12px] font-extrabold text-ink">Saída rápida</p>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-[#53644f]">
            Escaneie o código de barras e movimente em segundos.
          </p>
          <Button asChild variant="ink" size="sm" className="mt-3 h-8 w-full text-[11px]">
            <Link href="/movimentacoes?scanner=1">Abrir scanner</Link>
          </Button>
        </div>

        <div className="border-t border-line p-3">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex w-full items-center gap-2.5 rounded-xl p-2 text-left transition hover:bg-[#f3f6ef]">
                <Avatar name={data.user.fullName} src={data.user.avatarUrl} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12px] font-bold text-ink">{data.user.fullName}</span>
                  <span className="block truncate text-[10px] text-muted-foreground">{data.user.email}</span>
                </span>
                <ChevronDown className="size-3.5 text-muted-foreground" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-[230px]">
              <DropdownMenuLabel>Conta</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => router.push("/configuracoes")}>
                <Settings /> Configurações
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => router.push("/privacidade")}>
                <ShieldCheck /> Privacidade e LGPD
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem destructive onClick={handleSignOut}>
                <LogOut /> Sair da conta
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>

      <div className="lg:pl-[258px]">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-sand/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <Link href="/dashboard" className="lg:hidden" aria-label="Estoqueia">
            <LogoMark className="size-8" />
          </Link>
          <div className="hidden min-w-0 flex-1 items-center gap-2 md:flex">
            <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
              {data.company.name}
            </span>
            {mode === "demo" ? (
              <Badge variant="lime" className="h-5 px-2 text-[9px]">
                <Sparkles className="size-2.5" /> Demonstração
              </Badge>
            ) : null}
          </div>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <Link
              href="/produtos"
              className="hidden h-9 items-center gap-2 rounded-xl border border-line bg-white px-3 text-[12px] text-muted-foreground shadow-xs transition hover:border-brand-200 sm:flex sm:w-52"
            >
              <Package className="size-3.5" />
              Buscar produtos…
            </Link>
            <Link
              href="/produtos?filtro=baixo"
              className="relative grid size-9 place-items-center rounded-xl text-muted-foreground transition hover:bg-white hover:text-ink"
              aria-label={`Alertas de estoque baixo${lowStock ? `: ${lowStock} produtos` : ""}`}
            >
              <Bell className="size-[18px]" />
              {lowStock > 0 ? (
                <span className="absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-[#c26a2e] px-1 text-[8px] font-bold leading-4 text-white">
                  {lowStock > 9 ? "9+" : lowStock}
                </span>
              ) : null}
            </Link>
            <Button asChild size="sm" variant="default" className="hidden h-9 sm:inline-flex">
              <Link href="/notas/nova">
                <ScanBarcode className="size-4" />
                Nova nota
              </Link>
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="ml-0.5 rounded-full ring-offset-2 transition focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="sr-only">Abrir menu da conta de</span>
                  <Avatar name={data.user.fullName} src={data.user.avatarUrl} size="sm" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-[240px]">
                <DropdownMenuLabel className="normal-case">
                  <span className="block text-[12px] font-bold tracking-normal text-ink">{data.user.fullName}</span>
                  <span className="block truncate text-[10px] font-normal text-muted-foreground">{data.user.email}</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push("/produtos")}>
                  <Package /> Produtos
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => router.push("/configuracoes")}>
                  <Settings /> Configurações
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => router.push("/privacidade")}>
                  <ShieldCheck /> Privacidade
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => router.push("/ajuda")}>
                  <CircleHelp /> Ajuda
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem destructive onClick={handleSignOut}>
                  <LogOut /> Sair
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <button
              onClick={() => setMoreOpen(true)}
              className="grid size-9 place-items-center rounded-xl text-muted-foreground transition hover:bg-white hover:text-ink lg:hidden"
              aria-label="Abrir mais opções"
            >
              <Menu className="size-5" />
            </button>
          </div>
        </header>

        <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-[1440px] px-4 pb-28 pt-5 focus:outline-none sm:px-6 sm:pt-7 lg:px-8 lg:pb-12">
          {children}
        </main>
      </div>

      <nav
        className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 backdrop-blur-md lg:hidden"
        aria-label="Navegação rápida"
      >
        <div className="mx-auto grid h-[62px] max-w-md grid-cols-5 items-center px-2">
          {MOBILE_NAV.slice(0, 2).map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center gap-0.5 rounded-lg py-1.5 text-[9px] font-semibold",
                  active ? "text-brand-700" : "text-muted-foreground",
                )}
                aria-current={active ? "page" : undefined}
              >
                <item.icon className="size-[19px]" />
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/movimentacoes?scanner=1"
            className="mx-auto -mt-6 grid size-14 place-items-center rounded-2xl bg-ink text-lime shadow-lg shadow-ink/25 ring-4 ring-sand transition active:scale-95"
            aria-label="Escanear código de barras e movimentar"
          >
            <ScanBarcode className="size-6" />
          </Link>
          {MOBILE_NAV.slice(2).map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center gap-0.5 rounded-lg py-1.5 text-[9px] font-semibold",
                  active ? "text-brand-700" : "text-muted-foreground",
                )}
                aria-current={active ? "page" : undefined}
              >
                <item.icon className="size-[19px]" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen} title="Mais opções" side="right">
        <div className="space-y-1">
          {[
            { href: "/notas/nova", label: "Nova nota por foto", icon: ScanBarcode },
            { href: "/importar", label: "Importar estoque", icon: FileUp },
            { href: "/clientes/devedores", label: "Devedores / Fiado", icon: Wallet },
            { href: "/equipe", label: "Equipe", icon: Users, adminOnly: true },
            { href: "/configuracoes", label: "Configurações", icon: Settings },
            { href: "/privacidade", label: "Privacidade e LGPD", icon: ShieldCheck },
            { href: "/ajuda", label: "Central de ajuda", icon: CircleHelp },
          ]
            .filter((item) => !("adminOnly" in item && item.adminOnly) || isAdmin)
            .map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMoreOpen(false)}
                className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-ink transition hover:bg-[#f3f6ef]"
              >
                <item.icon className="size-4 text-brand-600" />
                {item.label}
              </Link>
            ))}
          <div className="my-2 h-px bg-line" />
          <button
            onClick={handleSignOut}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold text-destructive transition hover:bg-[#fdf0ec]"
          >
            <LogOut className="size-4" /> Sair da conta
          </button>
          <div className="flex items-center gap-2 rounded-xl bg-[#f7f8f4] px-3 py-2 text-[10px] text-muted-foreground">
            <Boxes className="size-3.5" />
            {data.company.name} · {mode === "demo" ? "dados locais de demonstração" : "conectado ao Supabase"}
          </div>
        </div>
      </Sheet>
    </div>
  );
}
