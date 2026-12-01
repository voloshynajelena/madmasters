import Link from 'next/link';
import { PageLayout } from '@/components/layout/page-layout';

/**
 * Replaces Next's bare "404 | This page could not be found" — no header, no
 * way back — which is what a dead case-study link or an old URL landed on.
 */
export default function NotFound() {
  return (
    <PageLayout locale="en" title="Page not found" subtitle="Page introuvable">
      <div className="py-20">
        <div className="container-section max-w-xl mx-auto text-center">
          <p className="text-6xl font-bold text-accent mb-4">404</p>
          <p className="text-foreground/70 mb-8">
            The page you were looking for has moved or no longer exists.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/" className="px-6 py-3 bg-accent text-white rounded-lg hover:bg-accent/90 transition-colors">
              Back to home
            </Link>
            <Link href="/work" className="px-6 py-3 border border-foreground/20 rounded-lg hover:border-accent hover:text-accent transition-colors">
              See our work
            </Link>
          </div>
        </div>
      </div>
    </PageLayout>
  );
}
