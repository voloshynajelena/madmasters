'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { PageLayout } from '@/components/layout/page-layout';
import { categories, type PortfolioCategory } from '@/data/portfolio';
import { Skeleton, LoadingRegion } from '@/components/ui/skeleton';

interface PortfolioProject {
  id: string;
  slug: string;
  name: string;
  description: string;
  category?: string;
  /** What the API sends for Firestore projects; `category` is the static fallback's. */
  categories?: string[];
  tags: string[];
  thumbnail: string;
  industry: string;
}

/**
 * A project's categories, whichever field it carries. The filters compared
 * `category` alone, which Firestore projects never have — so every filter but
 * "All" showed (0) and an empty grid.
 */
function categoryLabel(id: string | undefined): string {
  return categories.find(c => c.id === id)?.labelFr ?? id ?? '';
}

function categoriesOf(p: PortfolioProject): string[] {
  if (p.categories && p.categories.length > 0) return p.categories;
  return p.category ? [p.category] : [];
}

// Static fallback portfolio data
const staticProjects: PortfolioProject[] = [
  { id: '1', slug: 'orangeschool', name: 'Orange School', description: 'Site web du centre linguistique', category: 'web', tags: ['Éducation', 'Réservation'], thumbnail: '/content/img/portfolio/orangeschool.png', industry: 'Éducation' },
  { id: '2', slug: 'yudenko', name: 'Yudenko', description: 'Portfolio de designer créatif', category: 'web', tags: ['Portfolio', 'Créatif'], thumbnail: '/content/img/portfolio/yudenko.png', industry: 'Design' },
  { id: '3', slug: 'slimbeauty', name: 'Slim Beauty', description: 'Plateforme de réservation spa', category: 'web', tags: ['Bien-être', 'Réservation'], thumbnail: '/content/img/portfolio/slimbeauty.png', industry: 'Bien-être' },
  { id: '4', slug: 'dneprlaw', name: 'Dneprlaw', description: 'Site cabinet juridique', category: 'web', tags: ['Juridique', 'Corporate'], thumbnail: '/content/img/portfolio/dneprlaw.png', industry: 'Juridique' },
  { id: '5', slug: 'winplast', name: 'Winplast', description: 'Fabricant fenêtres et portes', category: 'web', tags: ['Industrie', 'B2B'], thumbnail: '/content/img/portfolio/winplast.png', industry: 'Industrie' },
  { id: '6', slug: 'macarons', name: 'Macarons', description: 'E-commerce pâtisserie artisanale', category: 'e-commerce', tags: ['Alimentation', 'E-commerce'], thumbnail: '/content/img/portfolio/macarons.png', industry: 'Alimentation' },
  { id: '7', slug: 'avocado', name: 'Avocado', description: 'Plateforme e-commerce alimentaire', category: 'e-commerce', tags: ['Bio', 'Abonnement'], thumbnail: '/content/img/portfolio/avocado.png', industry: 'Alimentation' },
  { id: '8', slug: 'teplogarant', name: 'Teplogarant', description: 'Entreprise systèmes de chauffage', category: 'web', tags: ['Industriel', 'B2B'], thumbnail: '/content/img/portfolio/teplogarant.png', industry: 'HVAC' },
  { id: '9', slug: 'photovis', name: 'Photovis', description: 'Site studio photo', category: 'web', tags: ['Photographie', 'Portfolio'], thumbnail: '/content/img/portfolio/photovis.png', industry: 'Photographie' },
  { id: '10', slug: 'atlantika', name: 'Atlantika', description: 'Plateforme agence de voyage', category: 'e-commerce', tags: ['Voyage', 'Réservation'], thumbnail: '/content/img/portfolio/portfolio-atlantika.png', industry: 'Voyage' },
  { id: '11', slug: 'best-pc', name: 'Best PC', description: 'Magasin informatique', category: 'e-commerce', tags: ['Électronique', 'E-commerce'], thumbnail: '/content/img/portfolio/best-pc.png', industry: 'Commerce' },
  { id: '12', slug: 'btech', name: 'B-Tech', description: 'Cabinet conseil technologique', category: 'web', tags: ['Technologie', 'B2B'], thumbnail: '/content/img/portfolio/btech.png', industry: 'Technologie' },
];

export default function WorkPageFr() {
  const [projects, setProjects] = useState<PortfolioProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<PortfolioCategory>('all');

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      const res = await fetch('/api/portfolio');
      const data = await res.json();
      if (res.ok && data.projects && data.projects.length > 0) {
        setProjects(data.projects);
      } else {
        setProjects(staticProjects);
      }
    } catch (err) {
      console.error('Failed to fetch portfolio:', err);
      setProjects(staticProjects);
    } finally {
      setLoading(false);
    }
  };

  const filteredProjects = activeCategory === 'all'
    ? projects
    : projects.filter(p => categoriesOf(p).includes(activeCategory));

  return (
    <PageLayout locale="fr" title="Portfolio" subtitle="Nos projets réalisés">
      <div className="py-16">
        <div className="container-section">
          {/* Category Filter */}
          <div className="flex flex-wrap justify-center gap-1.5 sm:gap-2 mb-8 sm:mb-12 px-2">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-medium transition-all duration-300 ${
                  activeCategory === cat.id
                    ? 'bg-accent text-white shadow-lg shadow-accent/30'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300 hover:text-gray-900'
                }`}
              >
                {cat.labelFr}
                {cat.id !== 'all' && (
                  <span className="ml-1 sm:ml-2 text-[10px] sm:text-xs opacity-60">
                    ({projects.filter(p => categoriesOf(p).includes(cat.id)).length})
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Loading State */}
          {loading ? (
            <LoadingRegion
              label="Chargement des projets"
              className="flex flex-col gap-4 sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:gap-6 lg:gap-8"
            >
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="bg-white rounded-2xl overflow-hidden shadow-lg flex flex-row sm:flex-col">
                  <Skeleton className="w-1/3 min-w-[120px] sm:w-full h-28 sm:h-48 rounded-none" />
                  <div className="flex-1 p-4 sm:p-6 space-y-3">
                    <Skeleton className="h-5 w-2/3" />
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-3 w-4/5" />
                    <div className="flex gap-2 pt-1">
                      <Skeleton className="h-5 w-14 rounded-full" />
                      <Skeleton className="h-5 w-16 rounded-full" />
                    </div>
                  </div>
                </div>
              ))}
            </LoadingRegion>
          ) : (
            <>
              {/* Projects Grid - Horizontal on mobile, vertical cards on larger screens */}
              <div className="flex flex-col gap-4 sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:gap-6 lg:gap-8">
                {filteredProjects.map((project) => (
                  <Link
                    key={project.slug}
                    href={`/fr/work/${project.slug}`}
                    className="group bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-500 hover:-translate-y-1 flex flex-row sm:flex-col"
                  >
                    {/* Thumbnail */}
                    <div className="relative w-1/3 min-w-[120px] sm:w-full h-auto sm:h-48 overflow-hidden bg-gradient-to-br from-gray-100 to-gray-200">
                      <img
                        src={project.thumbnail}
                        alt={project.name}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                      />
                      {/* Category badge - hidden on mobile, visible on sm+ */}
                      <div className="hidden sm:block absolute bottom-4 left-4">
                        <span className="px-3 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wide shadow-lg bg-accent text-white">
                          {categoryLabel(categoriesOf(project)[0])}
                        </span>
                      </div>
                    </div>

                    {/* Content */}
                    <div className="flex-1 p-4 sm:p-6 flex flex-col justify-center sm:justify-start">
                      {/* Category badge - visible on mobile only */}
                      <span className="sm:hidden px-2 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wide bg-accent text-white self-start mb-2">
                        {categoryLabel(categoriesOf(project)[0])}
                      </span>

                      <h3 className="font-bold text-base sm:text-xl text-gray-900 group-hover:text-accent transition-colors mb-1 sm:mb-2">
                        {project.name}
                      </h3>

                      <p className="text-gray-600 text-xs sm:text-sm line-clamp-2 mb-2 sm:mb-4">
                        {project.description}
                      </p>

                      {/* Tags - hidden on mobile */}
                      {project.tags && project.tags.length > 0 && (
                        <div className="hidden sm:flex flex-wrap gap-2 mb-4">
                          {project.tags.slice(0, 3).map((tag) => (
                            <span
                              key={tag}
                              className="text-xs bg-gray-100 text-gray-600 px-3 py-1 rounded-full"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* View link */}
                      <div className="hidden sm:flex pt-4 border-t border-gray-100 items-center justify-between">
                        <span className="text-sm text-gray-400">
                          {project.industry}
                        </span>
                        <span className="text-accent font-medium text-sm flex items-center gap-1 group-hover:gap-2 transition-all">
                          Voir le projet
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                          </svg>
                        </span>
                      </div>

                      {/* Mobile view link */}
                      <span className="sm:hidden text-accent font-medium text-xs flex items-center gap-1 mt-auto">
                        Voir
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                        </svg>
                      </span>
                    </div>
                  </Link>
                ))}
              </div>

              {/* Empty State */}
              {filteredProjects.length === 0 && (
                <div className="text-center py-16">
                  <p className="text-foreground/60">Aucun projet trouvé dans cette catégorie.</p>
                  <button
                    onClick={() => setActiveCategory('all')}
                    className="mt-4 text-accent hover:underline"
                  >
                    Voir tous les projets
                  </button>
                </div>
              )}
            </>
          )}

          {/* Stats */}
          <div className="mt-10 sm:mt-16 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-6">
            <div className="text-center p-4 sm:p-6 bg-surface rounded-xl">
              <div className="text-2xl sm:text-3xl font-bold text-accent mb-1">{loading ? <Skeleton className="h-8 w-12 mx-auto bg-accent/20" /> : `${projects.length}+`}</div>
              <div className="text-foreground/60 text-xs sm:text-sm">Projets Réalisés</div>
            </div>
            <div className="text-center p-4 sm:p-6 bg-surface rounded-xl">
              <div className="text-2xl sm:text-3xl font-bold text-accent mb-1">50+</div>
              <div className="text-foreground/60 text-xs sm:text-sm">Clients Satisfaits</div>
            </div>
            <div className="text-center p-4 sm:p-6 bg-surface rounded-xl">
              <div className="text-2xl sm:text-3xl font-bold text-accent mb-1">10+</div>
              <div className="text-foreground/60 text-xs sm:text-sm">Années d'Expérience</div>
            </div>
            <div className="text-center p-4 sm:p-6 bg-surface rounded-xl">
              <div className="text-2xl sm:text-3xl font-bold text-accent mb-1">100%</div>
              <div className="text-foreground/60 text-xs sm:text-sm">Satisfaction Client</div>
            </div>
          </div>
        </div>
      </div>
    </PageLayout>
  );
}
