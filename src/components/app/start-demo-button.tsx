"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PlayCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { startDemoSession } from "@/lib/demo/session";
import { isDemoMode } from "@/lib/env";

export function StartDemoButton({
  variant = "lime",
  size = "lg",
  label = "Entrar na demonstração",
  className,
}: {
  variant?: "lime" | "ink" | "outline" | "default" | "secondary" | "ghost";
  size?: "default" | "sm" | "lg";
  label?: string;
  className?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  if (!isDemoMode()) return null;

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      loading={loading}
      className={className}
      onClick={() => {
        setLoading(true);
        startDemoSession();
        router.push("/dashboard");
      }}
    >
      {!loading ? <PlayCircle className="size-4" /> : null}
      {label}
    </Button>
  );
}
