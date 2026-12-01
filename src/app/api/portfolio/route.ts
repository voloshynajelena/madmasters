import { NextRequest, NextResponse } from 'next/server';
import { publishedProjects, publishedProjectBySlug } from '@/lib/public-projects';
import { staticProjects } from '@/lib/static-projects';

type CategoryType = 'web' | 'e-commerce' | 'branding' | 'marketing' | 'mobile';

// Normalize category values (handles legacy data with labels instead of values)
function normalizeCategory(cat: string): CategoryType | null {
  const normalized = cat.toLowerCase().trim();
  const categoryMap: Record<string, CategoryType> = {
    'web': 'web',
    'web development': 'web',
    'web-development': 'web',
    'web app': 'web',
    'web-app': 'web',
    'webapp': 'web',
    'website': 'web',
    'e-commerce': 'e-commerce',
    'ecommerce': 'e-commerce',
    'e commerce': 'e-commerce',
    'branding': 'branding',
    'brand': 'branding',
    'marketing': 'marketing',
    'mobile': 'mobile',
    'mobile apps': 'mobile',
    'mobile app': 'mobile',
  };
  return categoryMap[normalized] || null;
}

function normalizeCategories(categories: string[]): CategoryType[] {
  const normalized = new Set<CategoryType>();
  for (const cat of categories) {
    const norm = normalizeCategory(cat);
    if (norm) normalized.add(norm);
  }
  return Array.from(normalized);
}

export interface PublicPortfolioProject {
  id: string;
  slug: string;
  name: string;
  description: string;
  fullDescription?: string;
  category?: string; // Legacy single category
  categories?: string[]; // New multi-select categories
  tags: string[];
  thumbnail: string;
  images: string[];
  client: string;
  industry: string;
  year: number;
  services: string[];
  technologies: string[];
  liveUrl?: string;
  challenge?: string;
  solution?: string;
  results?: string[];
  testimonial?: {
    quote: string;
    author: string;
    role: string;
  };
  showOnHomepage?: boolean;
}

// Helper to get categories from a project (handles legacy)
function getProjectCategories(project: PublicPortfolioProject): string[] {
  const cats: string[] = [];
  if (project.categories && project.categories.length > 0) {
    cats.push(...project.categories);
  } else if (project.category) {
    cats.push(project.category);
  }
  // Normalize and return
  const normalized = normalizeCategories(cats.length > 0 ? cats : ['web']);
  return normalized.length > 0 ? normalized : ['web'];
}


// Reads the query string. Declared so the build does not try to prerender it,
// hit `request.url` inside the try below, and log a misleading error.
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const category = url.searchParams.get('category');
    const slug = url.searchParams.get('slug');

    // A single project goes through the same cached lookup the server-rendered
    // case-study page uses. This branch used to read both collections whole on
    // every call and return legacy documents with all their fields.
    if (slug) {
      const found = await publishedProjectBySlug(slug);
      if (!found) {
        return NextResponse.json({ error: 'Project not found' }, { status: 404 });
      }
      return NextResponse.json({ project: found.project, relatedProjects: found.related });
    }

    // Fetch all published projects through the one layer that knows how a
    // project becomes a public item. This used to be two inline mappings in
    // this file — one here, one in the by-slug branch — and they had drifted.
    let projects: PublicPortfolioProject[] = [];

    try {
      projects = (await publishedProjects()) as unknown as PublicPortfolioProject[];
    } catch (dbError) {
      console.error('Database error, using static data:', dbError);
    }

    // If no projects from database, use static data
    if (projects.length === 0) {
      projects = [...staticProjects];
    }

    // Filter by category if specified
    if (category && category !== 'all') {
      const normalizedFilter = normalizeCategory(category);
      if (normalizedFilter) {
        projects = projects.filter(p => getProjectCategories(p).includes(normalizedFilter));
      }
    }

    return NextResponse.json({ projects });
  } catch (error) {
    console.error('Error fetching portfolio:', error);
    return NextResponse.json({ projects: staticProjects });
  }
}
