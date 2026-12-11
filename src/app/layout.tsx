import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Manrope } from "next/font/google";
import { Toaster } from "sonner";
import { PwaRegister } from "@/components/pwa-register";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  ),
  title: {
    default: "Estoqueia — estoque sob controle, em qualquer lugar",
    template: "%s · Estoqueia",
  },
  description:
    "Gestão de estoque multiempresa para empresas brasileiras: importe seu estoque, dê entrada por foto de nota fiscal e acompanhe tudo pelo celular.",
  applicationName: "Estoqueia",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Estoqueia",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  openGraph: {
    title: "Estoqueia - estoque sob controle",
    description:
      "Importe o estoque do sistema antigo, dê entrada por foto de nota fiscal e acompanhe tudo pelo celular.",
    type: "website",
    locale: "pt_BR",
    siteName: "Estoqueia",
    images: [
      {
        url: "/icons/icon-512.png",
        width: 512,
        height: 512,
        alt: "Estoqueia — gestão de estoque",
      },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#0e7c66",
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={`${manrope.variable} ${plexMono.variable}`}>
      <body className="min-h-dvh bg-background text-foreground antialiased">
        <noscript>
          <style>{`[data-reveal]{opacity:1!important;transform:none!important}`}</style>
        </noscript>
        <nav aria-label="Atalhos de acessibilidade">
          <a
            href="#conteudo"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
          >
            Pular para o conteúdo
          </a>
        </nav>
        {children}
        <Toaster
          position="top-right"
          richColors
          closeButton
          toastOptions={{
            className: "font-sans",
            duration: 4200,
          }}
        />
        <PwaRegister />
      </body>
    </html>
  );
}
