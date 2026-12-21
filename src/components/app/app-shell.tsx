"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  CircleHelp,
  FileUp,
  LayoutGrid,
  LogOut,
  Settings,
  ShieldCheck,
  Users,
} from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { Avatar } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useApp, useAppData } from "@/components/providers/app-provider";
import { signOut } from "@/lib/auth";

export function AppShell({ children }: { children: React.ReactNode }) {
  const data = useAppData();
  const { mode } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const isAdmin = data.user.role === "admin";
  const onCentral = pathname === "/central";

  const handleSignOut = async () => {
    await signOut();
    router.replace("/login");
    router.refresh();
  };

  return (
    <div className="min-h-dvh bg-sand">
      <header className="sticky top-0 z-30 flex h-[58px] items-center gap-2 border-b border-line bg-white/90 px-4 backdrop-blur-md sm:gap-3 sm:px-6 lg:px-8">
        <Link
          href="/central"
          aria-label="Estoqueia, ir para a central"
          className="flex shrink-0 items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
        >
          <LogoMark className="size-8" />
          <span className="hidden text-[15px] font-extrabold leading-none tracking-[-0.045em] text-ink sm:inline">
            estoqueia<span className="text-brand-500">.</span>
          </span>
        </Link>

        <span className="mx-1 hidden h-5 w-px bg-line sm:block" aria-hidden="true" />

        <div className="flex min-w-0 items-center gap-1.5">
          <span
            className="max-w-[88px] truncate text-[11px] font-semibold text-muted-foreground sm:max-w-[220px] sm:text-[12px]"
            title={data.company.name}
          >
            {data.company.name}
          </span>
          {mode === "demo" ? (
            <span className="hidden shrink-0 rounded-full bg-[#f1f4ed] px-1.5 py-0.5 text-[8px] font-extrabold uppercase tracking-wide text-muted-foreground sm:inline">
              Demo
            </span>
          ) : null}
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
          {!onCentral ? (
            <Link
              href="/central"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-[12px] font-bold text-[#4d5b54] transition hover:bg-[#f3f6ef] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 sm:px-3"
            >
              <LayoutGrid className="size-4" />
              Central
            </Link>
          ) : null}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className="inline-flex h-9 items-center gap-1.5 rounded-xl px-1.5 transition hover:bg-[#f3f6ef] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
              >
                <span className="sr-only">Abrir menu da conta de {data.user.fullName}</span>
                <Avatar name={data.user.fullName} src={data.user.avatarUrl} size="sm" />
                <ChevronDown className="hidden size-3.5 text-muted-foreground sm:block" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-[240px]">
              <DropdownMenuLabel className="normal-case">
                <span className="block text-[12px] font-bold tracking-normal text-ink">{data.user.fullName}</span>
                <span className="block truncate text-[10px] font-normal text-muted-foreground">{data.user.email}</span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => router.push("/configuracoes")}>
                <Settings /> Configurações
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => router.push("/importar")}>
                <FileUp /> Importar estoque
              </DropdownMenuItem>
              {isAdmin ? (
                <DropdownMenuItem onClick={() => router.push("/equipe")}>
                  <Users /> Equipe
                </DropdownMenuItem>
              ) : null}
              <DropdownMenuItem onClick={() => router.push("/privacidade")}>
                <ShieldCheck /> Privacidade e LGPD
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
        </div>
      </header>

      <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-[1440px] px-4 pb-10 pt-5 focus:outline-none sm:px-6 sm:pt-7 lg:px-8 lg:pb-12">
        {children}
      </main>
    </div>
  );
}
