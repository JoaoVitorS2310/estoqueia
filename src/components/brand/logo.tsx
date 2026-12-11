import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      role="img"
      aria-label="Estoqueia"
      className={cn("size-9 shrink-0", className)}
    >
      <rect width="40" height="40" rx="11" fill="#0E7C66" />
      <rect x="10" y="11" width="20" height="4.2" rx="2.1" fill="#F7FFFB" />
      <rect x="10" y="18" width="14.5" height="4.2" rx="2.1" fill="#F7FFFB" opacity=".86" />
      <rect x="10" y="25" width="9" height="4.2" rx="2.1" fill="#F7FFFB" opacity=".62" />
      <circle cx="27.4" cy="27.1" r="2.9" fill="#D7F56B" />
    </svg>
  );
}

export function Logo({
  className,
  markClassName,
  showWordmark = true,
}: {
  className?: string;
  markClassName?: string;
  showWordmark?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark className={markClassName} />
      {showWordmark ? (
        <span className="text-[1.35rem] font-extrabold leading-none tracking-[-0.045em] text-ink">
          estoqueia<span className="text-brand-500">.</span>
        </span>
      ) : null}
    </span>
  );
}
