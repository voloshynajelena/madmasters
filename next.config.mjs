/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'firebasestorage.googleapis.com',
      },
    ],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
      {
        source: '/videos/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      // Legacy EN prefix redirects
      { source: '/en', destination: '/', permanent: true },
      { source: '/en/:path*', destination: '/:path*', permanent: true },

      // Old URL structure redirects. There are no per-service pages, so the
      // three old service URLs land on /services rather than a 404.
      { source: '/web', destination: '/services', permanent: true },
      { source: '/marketing', destination: '/services', permanent: true },
      { source: '/programming', destination: '/services', permanent: true },
      { source: '/portfolio', destination: '/work', permanent: true },
      { source: '/portfolio/portfolio-:slug.html', destination: '/work/:slug', permanent: true },
      { source: '/breef', destination: '/brief', permanent: true },
      { source: '/calc', destination: '/calculator', permanent: true },
      { source: '/contacts', destination: '/contact', permanent: true },
    ];
  },
};

export default nextConfig;
