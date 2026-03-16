/** @type {import('next').NextConfig} */
const nextConfig = {
  // Scaffold runs locally — no external image domains needed
  images: {
    unoptimized: true,
  },
};

module.exports = nextConfig;
