'use client';

import { useEffect } from 'react';
import Link from 'next/link';

/** A failed render shows a way out instead of Next's blank error screen. */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert" className="min-h-[60vh] flex flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="text-foreground/60 max-w-md">
        This page failed to load. Try again, and if it keeps happening, come back in a few minutes.
      </p>
      <div className="flex gap-3">
        <button onClick={reset} className="px-5 py-2.5 bg-accent text-white rounded-lg hover:bg-accent/90 transition-colors">
          Try again
        </button>
        <Link href="/admin" className="px-5 py-2.5 border border-foreground/20 rounded-lg hover:border-accent transition-colors">
          Dashboard
        </Link>
      </div>
    </div>
  );
}
