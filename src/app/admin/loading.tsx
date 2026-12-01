import { Skeleton, LoadingRegion } from '@/components/ui/skeleton';

/**
 * Shown inside the admin shell while a server-rendered admin page loads, so the
 * sidebar stays put and the content area shows the shape of a list page.
 */
export default function AdminLoading() {
  return (
    <LoadingRegion label="Loading">
      <div className="flex items-center justify-between mb-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-10 w-32 rounded-lg" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
      <div className="space-y-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-14 rounded-lg" />
        ))}
      </div>
    </LoadingRegion>
  );
}
