/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  // Note: Next.js native Image optimization requires a server. 
  // For static mobile apps, we must use unoptimized images.
  images: {
    unoptimized: true, 
  },
};

module.exports = nextConfig;