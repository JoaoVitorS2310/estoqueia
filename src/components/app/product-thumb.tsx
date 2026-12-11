"use client";

import { useState } from "react";
import { ImageOff, Package } from "lucide-react";
import { cn } from "@/lib/utils";

export function ProductThumb({
  src,
  name,
  categoryColor,
  className,
  size = "md",
}: {
  src?: string | null;
  name: string;
  categoryColor?: string;
  className?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
}) {
  const [broken, setBroken] = useState(false);
  const sizes = {
    xs: "size-8 rounded-lg",
    sm: "size-10 rounded-lg",
    md: "size-12 rounded-xl",
    lg: "size-20 rounded-xl",
    xl: "size-32 rounded-2xl sm:size-40",
  };
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  if (!src || broken) {
    return (
      <span
        aria-hidden
        className={cn(
          "relative grid shrink-0 place-items-center overflow-hidden border border-line/70 text-white",
          sizes[size],
          className,
        )}
        style={{
          background: categoryColor
            ? `linear-gradient(145deg, ${categoryColor} 0%, ${categoryColor}cc 100%)`
            : "linear-gradient(145deg, #14715f 0%, #0b4b3f 100%)",
        }}
      >
        <span className="absolute inset-0 dot-grid opacity-20" />
        {size === "xs" || size === "sm" ? (
          <Package className="relative size-4 opacity-90" />
        ) : (
          <span className="relative text-sm font-extrabold tracking-tight opacity-95">{initials}</span>
        )}
      </span>
    );
  }

  return (
    <span
      className={cn(
        "relative block shrink-0 overflow-hidden border border-line/70 bg-[#f1f4ed]",
        sizes[size],
        className,
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={name}
        loading="lazy"
        onError={() => setBroken(true)}
        className="size-full object-cover"
      />
    </span>
  );
}

export function ImagePlaceholder({ label = "Sem foto" }: { label?: string }) {
  return (
    <span className="grid size-12 shrink-0 place-items-center rounded-xl border border-dashed border-line bg-[#f7f8f4] text-muted-foreground">
      <ImageOff className="size-4" aria-hidden />
      <span className="sr-only">{label}</span>
    </span>
  );
}
