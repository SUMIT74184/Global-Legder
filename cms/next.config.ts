import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

// The admin is opened through the site's domain (the site forwards /admin here), so the browser's
// Origin is the site, not this server. Next rejects server actions from other origins unless listed.
const siteHost = new URL(process.env.PAYLOAD_PUBLIC_URL || 'http://localhost:4321').host

const nextConfig: NextConfig = {
  experimental: {
    serverActions: { allowedOrigins: [siteHost] },
  },
  // The public site is the Astro app; this server only hosts the admin panel and the API.
  async redirects() {
    return [{ source: '/', destination: '/admin', permanent: false }]
  },
  images: {
    localPatterns: [
      {
        pathname: '/cms-api/media/file/**',
      },
    ],
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
