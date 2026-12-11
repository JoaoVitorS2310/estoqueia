import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export function Stepper({
  steps,
  current,
  className,
}: {
  steps: string[];
  current: number;
  className?: string;
}) {
  return (
    <ol className={cn("flex w-full items-center gap-2 overflow-x-auto pb-1 scroll-thin", className)}>
      {steps.map((step, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li key={step} className="flex shrink-0 items-center gap-2">
            <span
              className={cn(
                "grid size-7 place-items-center rounded-full border text-[11px] font-bold transition-colors",
                done && "border-brand-600 bg-brand-600 text-white",
                active && "border-brand-600 bg-brand-50 text-brand-700 ring-4 ring-brand-50",
                !done && !active && "border-line bg-white text-muted-foreground",
              )}
              aria-current={active ? "step" : undefined}
            >
              {done ? <Check className="size-3.5" strokeWidth={3} /> : index + 1}
            </span>
            <span
              className={cn(
                "text-[12px] font-semibold",
                active ? "text-ink" : done ? "text-brand-700" : "text-muted-foreground",
              )}
            >
              {step}
            </span>
            {index < steps.length - 1 ? (
              <span className={cn("mx-1 h-px w-6 sm:w-10", done ? "bg-brand-300" : "bg-line")} />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
