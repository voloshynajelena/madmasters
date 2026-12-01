import { cn } from '@/lib/utils';

/**
 * A placeholder block shaped like the content that is about to arrive.
 * Preferred over a spinner: the layout does not jump when the data lands, and
 * the reader can see what kind of page is loading.
 */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn('animate-pulse rounded-md bg-foreground/10', className)} />;
}

/** Announces the loading state once to screen readers; the skeletons are hidden from them. */
export function LoadingRegion({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}
