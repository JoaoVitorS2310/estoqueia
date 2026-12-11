import { cn, initials } from "@/lib/utils";

export function Avatar({
  name,
  src,
  className,
  size = "md",
}: {
  name: string;
  src?: string | null;
  className?: string;
  size?: "xs" | "sm" | "md" | "lg";
}) {
  const sizes = {
    xs: "size-6 text-[9px]",
    sm: "size-8 text-[10px]",
    md: "size-9 text-[11px]",
    lg: "size-12 text-sm",
  };
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-100 font-bold uppercase tracking-wide text-brand-800 ring-1 ring-inset ring-brand-600/10",
        sizes[size],
        className,
      )}
      aria-hidden={!name ? true : undefined}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="size-full object-cover" />
      ) : (
        initials(name || "?")
      )}
    </span>
  );
}
