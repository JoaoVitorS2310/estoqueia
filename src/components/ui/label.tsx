"use client";

import * as React from "react";
import * as LabelPrimitive from "@radix-ui/react-label";
import { cn } from "@/lib/utils";

const Label = React.forwardRef<
  React.ElementRef<typeof LabelPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root> & { optional?: boolean }
>(({ className, children, optional, ...props }, ref) => (
  <LabelPrimitive.Root
    ref={ref}
    className={cn(
      "flex items-center gap-1 text-[13px] font-semibold leading-none text-ink/90",
      className,
    )}
    {...props}
  >
    {children}
    {optional ? (
      <span className="font-normal text-muted-foreground">(opcional)</span>
    ) : null}
  </LabelPrimitive.Root>
));
Label.displayName = "Label";

export { Label };
