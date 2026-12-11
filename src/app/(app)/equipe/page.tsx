import type { Metadata } from "next";
import { TeamView } from "@/components/team/team-view";

export const metadata: Metadata = {
  title: "Equipe",
  description: "Convide operadores e administradores para o estoque da empresa.",
};

export default function TeamPage() {
  return <TeamView />;
}
