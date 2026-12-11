"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export function Sheet({
  open,
  onOpenChange,
  children,
  side = "right",
  title,
  description,
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
  side?: "right" | "left" | "bottom";
  title: string;
  description?: string;
  className?: string;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-[3px]" />
        <DialogPrimitive.Content
          className={cn(
            "fixed z-50 flex flex-col border-line bg-white shadow-pop focus:outline-none",
            side === "right" && "inset-y-0 right-0 w-full max-w-md border-l data-[state=open]:animate-fade-in",
            side === "left" && "inset-y-0 left-0 w-[86%] max-w-xs border-r",
            side === "bottom" && "inset-x-0 bottom-0 max-h-[88dvh] rounded-t-2xl border-t",
            className,
          )}
        >
          <div className="flex items-start justify-between gap-4 border-b border-line/80 px-5 py-4">
            <div>
              <DialogPrimitive.Title className="text-base font-bold text-ink">{title}</DialogPrimitive.Title>
              {description ? (
                <DialogPrimitive.Description className="mt-0.5 text-xs text-muted-foreground">
                  {description}
                </DialogPrimitive.Description>
              ) : null}
            </div>
            <DialogPrimitive.Close className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-ink">
              <X className="size-4" />
              <span className="sr-only">Fechar</span>
            </DialogPrimitive.Close>
          </div>
          <div className="scroll-thin flex-1 overflow-y-auto p-5">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
