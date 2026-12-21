import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "Fiados" };

export default function FiadosPage() {
  redirect("/clientes/devedores");
}
