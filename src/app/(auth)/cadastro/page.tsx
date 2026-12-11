import type { Metadata } from "next";
import { SignupForm } from "@/components/auth/signup-form";

export const metadata: Metadata = {
  title: "Criar conta",
  description: "Crie a conta da sua empresa no Estoqueia em menos de um minuto.",
  alternates: { canonical: "/cadastro" },
};

export default function SignupPage() {
  return <SignupForm />;
}
