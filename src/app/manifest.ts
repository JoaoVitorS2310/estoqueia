import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Estoqueia — Gestão de estoque",
    short_name: "Estoqueia",
    description:
      "Estoque sob controle: importe, dê entrada por foto de nota fiscal e acompanhe movimentações.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f6f7f3",
    theme_color: "#0e7c66",
    lang: "pt-BR",
    categories: ["business", "productivity"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Escanear código",
        short_name: "Escanear",
        url: "/movimentacoes?scanner=1",
      },
      {
        name: "Nova nota fiscal",
        short_name: "Nova nota",
        url: "/notas/nova",
      },
      {
        name: "Produtos",
        short_name: "Produtos",
        url: "/produtos",
      },
    ],
  };
}
