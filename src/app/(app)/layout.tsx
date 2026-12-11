import type { Metadata } from "next";
import { AppLayout } from "@/components/app/app-layout";

export const metadata: Metadata = {
  title: {
    default: "Painel",
    template: "%s · Estoqueia",
  },
  description:
    "Painel do Estoqueia: acompanhe saldos, movimentações e notas fiscais da sua empresa.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AppGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppLayout>{children}</AppLayout>;
}
