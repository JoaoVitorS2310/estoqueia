import type { MetadataRoute } from "next";
import { APP_URL } from "@/lib/env";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = APP_URL.replace(/\/$/, "");
  const lastModified = new Date();

  return [
    { url: `${base}/`, lastModified, changeFrequency: "monthly", priority: 1 },
    { url: `${base}/ajuda`, lastModified, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/cadastro`, lastModified, changeFrequency: "yearly", priority: 0.7 },
    { url: `${base}/login`, lastModified, changeFrequency: "yearly", priority: 0.5 },
    { url: `${base}/privacidade`, lastModified, changeFrequency: "yearly", priority: 0.4 },
    { url: `${base}/termos`, lastModified, changeFrequency: "yearly", priority: 0.4 },
  ];
}
