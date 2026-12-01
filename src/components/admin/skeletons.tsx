import { Skeleton, LoadingRegion } from '@/components/ui/skeleton';

/**
 * Admin loading placeholders. These replace a mix of bare "Loading..." text
 * (some of it `text-white/60`, invisible on the light admin theme) and
 * spinners, so every list and editor loads with the same shape.
 */
export function AdminListSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <LoadingRegion label="Loading" className="space-y-3">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 p-4 rounded-lg bg-surface border border-border">
          <Skeleton className="h-10 w-10 rounded-lg shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-2/3" />
          </div>
          <Skeleton className="h-8 w-20 rounded-md shrink-0" />
        </div>
      ))}
    </LoadingRegion>
  );
}

export function AdminFormSkeleton({ fields = 6 }: { fields?: number }) {
  return (
    <LoadingRegion label="Loading" className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-10 w-28 rounded-lg" />
      </div>
      <div className="space-y-5 p-6 rounded-xl bg-surface border border-border">
        {Array.from({ length: fields }, (_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className={i % 3 === 2 ? 'h-24 w-full' : 'h-10 w-full'} />
          </div>
        ))}
      </div>
    </LoadingRegion>
  );
}
