import Link from 'next/link';
import { PageLayout } from '@/components/layout/page-layout';
import type { PublicProject } from '@/lib/public-projects';

type Locale = 'en' | 'fr';

const LABELS = {
  en: {
    home: 'Home',
    work: 'Work',
    overview: 'Overview',
    challenge: 'The Challenge',
    solution: 'Our Solution',
    results: 'Results',
    gallery: 'Project Gallery',
    details: 'Project Details',
    client: 'Client',
    industry: 'Industry',
    year: 'Year',
    category: 'Category',
    visit: 'Visit Website →',
    services: 'Services Provided',
    technologies: 'Technologies Used',
    tags: 'Tags',
    ctaTitle: 'Like what you see?',
    ctaText: "Let's discuss your project and bring your vision to life.",
    ctaButton: 'Start Your Project',
    related: 'Related Projects',
    back: '← Back to Projects',
    image: 'Image',
  },
  fr: {
    home: 'Accueil',
    work: 'Réalisations',
    overview: 'Aperçu',
    challenge: 'Le Défi',
    solution: 'Notre Solution',
    results: 'Résultats',
    gallery: 'Galerie du Projet',
    details: 'Détails du Projet',
    client: 'Client',
    industry: 'Industrie',
    year: 'Année',
    category: 'Catégorie',
    visit: 'Visiter le Site →',
    services: 'Services Fournis',
    technologies: 'Technologies Utilisées',
    tags: 'Tags',
    ctaTitle: 'Vous aimez ce que vous voyez?',
    ctaText: 'Discutons de votre projet et donnons vie à votre vision.',
    ctaButton: 'Démarrer Votre Projet',
    related: 'Projets Similaires',
    back: '← Retour aux Projets',
    image: 'Image',
  },
} as const;

/**
 * A case study, rendered on the server. EN and FR were two 360-line copies of
 * this that had drifted — the EN one hard-coded gray text and went unreadable
 * in dark mode. One markup, two label sets.
 */
export function ProjectCase({
  project,
  related,
  locale,
}: {
  project: PublicProject;
  related: PublicProject[];
  locale: Locale;
}) {
  const t = LABELS[locale];
  const prefix = locale === 'fr' ? '/fr' : '';
  const hero = project.images[0] || project.thumbnail;

  return (
    <PageLayout locale={locale} title={project.name} subtitle={project.description}>
      <div className="py-16">
        <div className="container-section">
          <nav aria-label="Breadcrumb" className="mb-8">
            <ol className="flex items-center gap-2 text-sm text-foreground/60">
              <li>
                <Link href={prefix || '/'} className="hover:text-accent transition-colors">
                  {t.home}
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link href={`${prefix}/work`} className="hover:text-accent transition-colors">
                  {t.work}
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li className="text-foreground" aria-current="page">{project.name}</li>
            </ol>
          </nav>

          {hero && (
            <div className="relative aspect-video rounded-2xl overflow-hidden mb-12 shadow-2xl bg-foreground/5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={hero} alt={project.name} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12">
            <div className="lg:col-span-2 space-y-8 sm:space-y-12">
              <section>
                <h2 className="text-xl sm:text-2xl font-bold mb-3 sm:mb-4">{t.overview}</h2>
                <p className="text-foreground/70 leading-relaxed text-base sm:text-lg">
                  {project.fullDescription || project.description}
                </p>
              </section>

              {project.challenge && (
                <section>
                  <h2 className="text-xl sm:text-2xl font-bold mb-3 sm:mb-4">{t.challenge}</h2>
                  <p className="text-foreground/70 leading-relaxed text-sm sm:text-base">{project.challenge}</p>
                </section>
              )}

              {project.solution && (
                <section>
                  <h2 className="text-xl sm:text-2xl font-bold mb-3 sm:mb-4">{t.solution}</h2>
                  <p className="text-foreground/70 leading-relaxed text-sm sm:text-base">{project.solution}</p>
                </section>
              )}

              {project.results && project.results.length > 0 && (
                <section>
                  <h2 className="text-2xl font-bold mb-4">{t.results}</h2>
                  <ul className="space-y-3">
                    {project.results.map((result, index) => (
                      <li key={index} className="flex items-start gap-3 text-foreground/70">
                        <span className="text-accent text-xl" aria-hidden="true">✓</span>
                        <span>{result}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {project.images.length > 1 && (
                <section>
                  <h2 className="text-2xl font-bold mb-6">{t.gallery}</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {project.images.slice(1).map((image, index) => (
                      <div
                        key={image}
                        className="relative aspect-video rounded-lg overflow-hidden shadow-lg hover:shadow-xl transition-shadow bg-foreground/5"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={image}
                          alt={`${project.name} — ${t.image} ${index + 2}`}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {project.testimonial?.quote && (
                <section className="bg-surface rounded-2xl p-5 sm:p-8">
                  <blockquote className="text-base sm:text-xl italic text-foreground/80 mb-3 sm:mb-4">
                    &ldquo;{project.testimonial.quote}&rdquo;
                  </blockquote>
                  <div className="flex items-center gap-3">
                    <div className="w-10 sm:w-12 h-10 sm:h-12 rounded-full bg-accent/20 flex items-center justify-center text-accent font-bold text-sm sm:text-base">
                      {project.testimonial.author?.charAt(0)}
                    </div>
                    <div>
                      <div className="font-semibold text-sm sm:text-base">{project.testimonial.author}</div>
                      <div className="text-foreground/60 text-xs sm:text-sm">{project.testimonial.role}</div>
                    </div>
                  </div>
                </section>
              )}
            </div>

            <aside className="space-y-4 sm:space-y-8">
              <div className="bg-surface rounded-2xl p-4 sm:p-6 space-y-4 sm:space-y-6">
                <h3 className="font-bold text-base sm:text-lg border-b border-foreground/10 pb-2 sm:pb-3">{t.details}</h3>
                <Detail label={t.client} value={project.client} />
                <Detail label={t.industry} value={project.industry} />
                <Detail label={t.year} value={project.year ? String(project.year) : ''} />
                <Detail label={t.category} value={project.categories.join(', ')} capitalize />
                {project.liveUrl && (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block w-full py-3 px-4 bg-accent text-white text-center rounded-lg hover:bg-accent/90 transition-colors font-medium"
                  >
                    {t.visit}
                  </a>
                )}
              </div>

              <ChipList title={t.services} items={project.services} variant="dots" />
              <ChipList title={t.technologies} items={project.technologies} variant="accent" />
              <ChipList title={t.tags} items={project.tags} variant="muted" />

              <div className="bg-gradient-to-br from-accent/20 to-accent/5 rounded-2xl p-4 sm:p-6 text-center">
                <h3 className="font-bold text-base sm:text-lg mb-2">{t.ctaTitle}</h3>
                <p className="text-foreground/60 text-xs sm:text-sm mb-3 sm:mb-4">{t.ctaText}</p>
                <Link
                  href={`${prefix}/brief`}
                  className="block w-full py-3 px-4 bg-accent text-white text-center rounded-lg hover:bg-accent/90 transition-colors font-medium"
                >
                  {t.ctaButton}
                </Link>
              </div>
            </aside>
          </div>

          {related.length > 0 && (
            <section className="mt-12 sm:mt-20">
              <h2 className="text-xl sm:text-2xl font-bold mb-6 sm:mb-8 text-center">{t.related}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
                {related.map(r => (
                  <Link
                    key={r.slug}
                    href={`${prefix}/work/${r.slug}`}
                    className="group relative aspect-[4/3] bg-surface overflow-hidden rounded-xl shadow-lg hover:shadow-xl transition-all duration-500"
                  >
                    {r.thumbnail && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={r.thumbnail}
                        alt={r.name}
                        loading="lazy"
                        decoding="async"
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                    <div className="absolute bottom-0 left-0 right-0 p-6">
                      <h3 className="text-white font-bold text-lg">{r.name}</h3>
                      <p className="text-white/70 text-sm line-clamp-2">{r.description}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <div className="mt-16 text-center">
            <Link href={`${prefix}/work`} className="inline-flex items-center gap-2 text-accent hover:underline">
              {t.back}
            </Link>
          </div>
        </div>
      </div>
    </PageLayout>
  );
}

function Detail({ label, value, capitalize }: { label: string; value: string; capitalize?: boolean }) {
  if (!value) return null;
  return (
    <div>
      <div className="text-foreground/60 text-sm mb-1">{label}</div>
      <div className={`font-medium${capitalize ? ' capitalize' : ''}`}>{value}</div>
    </div>
  );
}

function ChipList({
  title,
  items,
  variant,
}: {
  title: string;
  items?: string[];
  variant: 'dots' | 'accent' | 'muted';
}) {
  if (!items || items.length === 0) return null;
  return (
    <div className="bg-surface rounded-2xl p-4 sm:p-6">
      <h3 className="font-bold text-base sm:text-lg border-b border-foreground/10 pb-2 sm:pb-3 mb-3 sm:mb-4">{title}</h3>
      {variant === 'dots' ? (
        <ul className="space-y-2">
          {items.map(item => (
            <li key={item} className="flex items-center gap-2 text-foreground/70">
              <span className="w-1.5 h-1.5 rounded-full bg-accent" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-wrap gap-2">
          {items.map(item => (
            <span
              key={item}
              className={
                variant === 'accent'
                  ? 'px-3 py-1 bg-accent/10 text-accent rounded-full text-sm'
                  : 'px-3 py-1 bg-foreground/5 text-foreground/70 rounded-full text-sm'
              }
            >
              {item}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
