import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function PageSkeleton({ cards = 4 }: { cards?: number }) {
  return (
    <div className="space-y-6" aria-busy="true" aria-live="polite">
      <span className="sr-only">Carregando dados…</span>
      <div className="space-y-2">
        <div className="skeleton h-3 w-24 rounded-full" />
        <div className="skeleton h-8 w-64 rounded-lg" />
        <div className="skeleton h-4 w-80 max-w-full rounded-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: cards }).map((_, index) => (
          <Card key={index} className="space-y-3 p-5">
            <div className="skeleton h-3 w-24 rounded-full" />
            <div className="skeleton h-7 w-32 rounded-md" />
            <div className="skeleton h-3 w-40 rounded-full" />
          </Card>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="h-80 p-5 lg:col-span-2">
          <div className="skeleton h-full w-full rounded-xl" />
        </Card>
        <Card className="h-80 p-5">
          <div className="skeleton h-full w-full rounded-xl" />
        </Card>
      </div>
    </div>
  );
}

export function RowsSkeleton({ rows = 6, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn("space-y-2", className)} aria-busy="true">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="skeleton h-14 w-full rounded-xl" />
      ))}
    </div>
  );
}

export function LoadingScreen({ label = "Carregando Estoqueia…" }: { label?: string }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-sand">
      <div className="flex flex-col items-center gap-4">
        <span className="relative grid size-12 place-items-center rounded-2xl bg-brand-600 text-white">
          <span className="absolute inset-0 animate-ping rounded-2xl bg-brand-500/30" />
          <span className="relative text-lg font-extrabold">e</span>
        </span>
        <p className="text-sm font-medium text-muted-foreground" role="status">
          {label}
        </p>
      </div>
    </div>
  );
}
