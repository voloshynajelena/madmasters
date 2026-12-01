/**
 * The pre-Firestore portfolio. Served when the database has nothing for a slug
 * (or is unreachable), so the old /portfolio/portfolio-*.html redirects still
 * land on a real page. Shared by the API route and the server-rendered case
 * study page.
 */
export interface StaticProject {
  id: string;
  slug: string;
  name: string;
  description: string;
  fullDescription?: string;
  category: string;
  tags: string[];
  thumbnail: string;
  images: string[];
  client: string;
  industry: string;
  year: number;
  services: string[];
  technologies: string[];
}

export const staticProjects: StaticProject[] = [
  { id: '1', slug: 'orangeschool', name: 'Orange School', description: 'Linguistic center website with online booking', fullDescription: 'A comprehensive website for a language learning center featuring course booking, student portal, and multi-language support.', category: 'web', tags: ['Education', 'Booking'], thumbnail: '/content/img/portfolio/orangeschool.png', images: ['/content/img/portfolio/orangeschool.png'], client: 'Orange School', industry: 'Education', year: 2023, services: ['Web Design', 'Development', 'CMS'], technologies: ['React', 'Node.js', 'PostgreSQL'] },
  { id: '2', slug: 'yudenko', name: 'Yudenko', description: 'Designer portfolio showcasing creative work', fullDescription: 'An elegant portfolio website for a creative designer, featuring smooth animations and a minimalist aesthetic.', category: 'web', tags: ['Portfolio', 'Creative'], thumbnail: '/content/img/portfolio/yudenko.png', images: ['/content/img/portfolio/yudenko.png'], client: 'Yudenko Studio', industry: 'Design', year: 2023, services: ['Web Design', 'Development'], technologies: ['Next.js', 'Tailwind CSS', 'Framer Motion'] },
  { id: '3', slug: 'slimbeauty', name: 'Slim Beauty', description: 'Massage salon booking platform', fullDescription: 'A modern booking platform for a wellness spa, featuring online appointments, service catalog, and customer reviews.', category: 'web', tags: ['Wellness', 'Booking'], thumbnail: '/content/img/portfolio/slimbeauty.png', images: ['/content/img/portfolio/slimbeauty.png'], client: 'Slim Beauty Spa', industry: 'Wellness', year: 2022, services: ['Web Design', 'Development', 'Booking System'], technologies: ['React', 'Node.js', 'MongoDB'] },
  { id: '4', slug: 'dneprlaw', name: 'Dneprlaw', description: 'Legal services firm website', fullDescription: 'Professional website for a law firm featuring service descriptions, attorney profiles, and contact forms.', category: 'web', tags: ['Legal', 'Corporate'], thumbnail: '/content/img/portfolio/dneprlaw.png', images: ['/content/img/portfolio/dneprlaw.png'], client: 'Dneprlaw', industry: 'Legal', year: 2022, services: ['Web Design', 'Development'], technologies: ['WordPress', 'PHP', 'MySQL'] },
  { id: '5', slug: 'winplast', name: 'Winplast', description: 'Windows & doors manufacturer', fullDescription: 'Corporate website for a manufacturing company featuring product catalog, configurator, and dealer locator.', category: 'web', tags: ['Manufacturing', 'B2B'], thumbnail: '/content/img/portfolio/winplast.png', images: ['/content/img/portfolio/winplast.png'], client: 'Winplast', industry: 'Manufacturing', year: 2022, services: ['Web Design', 'Development', 'Product Catalog'], technologies: ['React', 'Node.js', 'PostgreSQL'] },
  { id: '6', slug: 'macarons', name: 'Macarons', description: 'Artisan bakery e-commerce', fullDescription: 'Beautiful e-commerce website for an artisan bakery featuring online ordering and delivery scheduling.', category: 'e-commerce', tags: ['Food', 'E-commerce'], thumbnail: '/content/img/portfolio/macarons.png', images: ['/content/img/portfolio/macarons.png'], client: 'Macarons Bakery', industry: 'Food & Beverage', year: 2023, services: ['E-commerce', 'Web Design', 'Payment Integration'], technologies: ['Shopify', 'Liquid', 'JavaScript'] },
  { id: '7', slug: 'avocado', name: 'Avocado', description: 'Health food e-commerce platform', fullDescription: 'Subscription-based health food delivery platform with personalized meal plans and recurring orders.', category: 'e-commerce', tags: ['Health Food', 'Subscription'], thumbnail: '/content/img/portfolio/avocado.png', images: ['/content/img/portfolio/avocado.png'], client: 'Avocado Foods', industry: 'Food & Beverage', year: 2023, services: ['E-commerce', 'Subscription System', 'Mobile App'], technologies: ['React Native', 'Node.js', 'Stripe'] },
  { id: '8', slug: 'teplogarant', name: 'Teplogarant', description: 'Heating systems company', fullDescription: 'Corporate website for HVAC company featuring service calculator, maintenance scheduling, and customer portal.', category: 'web', tags: ['Industrial', 'B2B'], thumbnail: '/content/img/portfolio/teplogarant.png', images: ['/content/img/portfolio/teplogarant.png'], client: 'Teplogarant', industry: 'HVAC', year: 2021, services: ['Web Design', 'Development', 'Calculator'], technologies: ['Vue.js', 'Laravel', 'MySQL'] },
  { id: '9', slug: 'photovis', name: 'Photovis', description: 'Photography studio website', fullDescription: 'Portfolio website for a photography studio with gallery, booking system, and client proofing area.', category: 'web', tags: ['Photography', 'Portfolio'], thumbnail: '/content/img/portfolio/photovis.png', images: ['/content/img/portfolio/photovis.png'], client: 'Photovis Studio', industry: 'Photography', year: 2022, services: ['Web Design', 'Gallery System', 'Booking'], technologies: ['Next.js', 'Cloudinary', 'PostgreSQL'] },
  { id: '10', slug: 'atlantika', name: 'Atlantika', description: 'Travel agency booking platform', fullDescription: 'Full-featured travel booking platform with tour packages, hotel reservations, and itinerary planning.', category: 'e-commerce', tags: ['Travel', 'Booking'], thumbnail: '/content/img/portfolio/portfolio-atlantika.png', images: ['/content/img/portfolio/portfolio-atlantika.png'], client: 'Atlantika Travel', industry: 'Travel', year: 2023, services: ['E-commerce', 'Booking System', 'API Integration'], technologies: ['React', 'Node.js', 'GraphQL'] },
  { id: '11', slug: 'best-pc', name: 'Best PC', description: 'Computer hardware store', fullDescription: 'E-commerce platform for computer hardware with PC configurator, price comparison, and reviews.', category: 'e-commerce', tags: ['Electronics', 'E-commerce'], thumbnail: '/content/img/portfolio/best-pc.png', images: ['/content/img/portfolio/best-pc.png'], client: 'Best PC', industry: 'Retail', year: 2022, services: ['E-commerce', 'Product Configurator', 'Inventory'], technologies: ['WooCommerce', 'PHP', 'MySQL'] },
  { id: '12', slug: 'btech', name: 'B-Tech', description: 'Technology consulting firm', fullDescription: 'Corporate website for IT consulting firm with service pages, case studies, and team profiles.', category: 'web', tags: ['Technology', 'B2B'], thumbnail: '/content/img/portfolio/btech.png', images: ['/content/img/portfolio/btech.png'], client: 'B-Tech Solutions', industry: 'Technology', year: 2023, services: ['Web Design', 'Development', 'SEO'], technologies: ['Next.js', 'Tailwind CSS', 'Sanity CMS'] },
];
