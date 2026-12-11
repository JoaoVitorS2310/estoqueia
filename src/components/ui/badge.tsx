import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold leading-5 tracking-[0.01em] [&_svg]:size-3",
  {
    variants: {
      variant: {
        default: "border-transparent bg-secondary text-secondary-foreground",
        brand: "border-brand-100 bg-brand-50 text-brand-700",
        success: "border-[#cdebd9] bg-[#effaf3] text-[#1c7a45]",
        warning: "border-[#f0dfb9] bg-[#fdf7e8] text-[#9a620f]",
        danger: "border-[#f1cec5] bg-[#fdf0ec] text-[#a63f27]",
        outline: "border-line bg-white text-muted-foreground",
        lime: "border-[#c4e34f] bg-lime text-ink",
        ink: "border-transparent bg-ink text-white",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
