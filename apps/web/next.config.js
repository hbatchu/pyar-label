/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // 'standalone' only for the ECS/Docker build (set BUILD_STANDALONE=1 there).
  // Amplify's SSR runtime needs the default output so it loads .env.production.
  output: process.env.BUILD_STANDALONE === '1' ? 'standalone' : undefined,
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      { protocol: 'https', hostname: 'cdn.pyarethniclabel.in' },
      { protocol: 'https', hostname: '*.cloudfront.net' },
      { protocol: 'https', hostname: '*.s3.ap-south-1.amazonaws.com' },
    ],
    minimumCacheTTL: 60 * 60 * 24 * 30, // 30d — slashes CloudFront origin hits
  },
  experimental: {
    optimizePackageImports: ['lucide-react', 'date-fns', '@react-email/components'],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
        ],
      },
      {
        source: '/_next/static/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
    ];
  },
  async redirects() {
    return [
      { source: '/products', destination: '/collections/all', permanent: true },
    ];
  },
};

module.exports = nextConfig;
