import type { Metadata } from "next";
import { InviteAccept } from "@/components/auth/invite-accept";

export const metadata: Metadata = {
  title: "Convite de equipe",
  description: "Aceite o convite e entre na empresa no Estoqueia.",
  robots: { index: false, follow: false },
};

export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <InviteAccept token={token} />;
}
