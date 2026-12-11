/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // ESPN serves team logos with a cache lifetime of minutes; keep our resized
    // copies for 31 days instead (logos almost never change).
    minimumCacheTTL: 2678400,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'a.espncdn.com',
      },
      {
        protocol: 'https',
        hostname: '**.supabase.co',
      },
    ],
  },
}

module.exports = nextConfig
