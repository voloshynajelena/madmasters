import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProjectCase } from '@/components/work/project-case';
import { publishedProjectBySlug, publishedProjects } from '@/lib/public-projects';

export const revalidate = 300;

type Props = { params: { slug: string } };

/**
 * Every published case study is prerendered and refreshed by ISR, so opening
 * one is instant and there is nothing to show a skeleton for. A loading.tsx
 * here would also wrap the page in Suspense, which flushes a 200 before
 * notFound() can run — unknown slugs need to stay real 404s.
 */
export async function generateStaticParams() {
  try {
    return (await publishedProjects()).filter(p => p.slug).map(p => ({ slug: p.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await publishedProjectBySlug(params.slug);
  // Thrown here rather than only in the page: metadata resolves before the
  // loading.tsx shell streams, so this is what turns the status into a 404.
  if (!found) notFound();
  const { project } = found;
  const image = project.images[0] || project.thumbnail;
  return {
    title: project.name,
    description: project.description,
    alternates: { canonical: `/fr/work/${project.slug}` },
    openGraph: {
      title: project.name,
      description: project.description,
      images: image ? [image] : undefined,
    },
  };
}

export default async function ProjectPage({ params }: Props) {
  const found = await publishedProjectBySlug(params.slug);
  if (!found) notFound();
  return <ProjectCase project={found.project} related={found.related} locale="fr" />;
}
