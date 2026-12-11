import type { MetadataRoute } from "next";
import { APP_URL } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  const base = APP_URL.replace(/\/$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/ajuda", "/privacidade", "/termos", "/login", "/cadastro"],
        disallow: [
          "/dashboard",
          "/produtos",
          "/movimentacoes",
          "/clientes",
          "/notas",
          "/importar",
          "/equipe",
          "/configuracoes",
          "/convite",
          "/api/",
          "/auth/",
        ],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
