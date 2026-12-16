import { postgresAdapter } from '@payloadcms/db-postgres'
import { resendAdapter } from '@payloadcms/email-resend'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { s3Storage } from '@payloadcms/storage-s3'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Articles } from './collections/Articles'
import { Media } from './collections/Media'
import { Subscribers } from './collections/Subscribers'
import { Users } from './collections/Users'
import { Profile } from './globals/Profile'
import { ledgerMCP } from './mcp'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

// Reads a setting, removing spaces and quote marks around it. Dashboards such as Vercel's keep
// quotes literally, so AWS_REGION="us-east-2" would otherwise reach the storage client with the quotes.
const env = (name: string) => {
  const value = process.env[name]?.trim().replace(/^(['"])(.*)\1$/, '$2').trim()
  return value || undefined
}

// The public address of the site, as an origin: "https://example.com" with no path or trailing slash.
// Payload trusts the login cookie on a save only when the browser's Origin header equals one of the
// addresses in `csrf`; anything else (a trailing slash in the env var, the CMS's own *.vercel.app
// address) makes saves run signed out, so new users fall back to Reader and edits are refused.
const origin = (url: string | undefined) => {
  try {
    return url ? new URL(url.includes('://') ? url : `https://${url}`).origin : undefined
  } catch {
    return undefined
  }
}
const SERVER_URL = origin(env('PAYLOAD_PUBLIC_URL')) || 'http://localhost:4321'
const TRUSTED_ORIGINS = [
  SERVER_URL,
  // The CMS's own addresses on Vercel, for when the admin is opened there instead of through the site.
  origin(env('VERCEL_PROJECT_PRODUCTION_URL')),
  origin(env('VERCEL_URL')),
  'http://localhost:3000',
].filter((o, i, all): o is string => Boolean(o) && all.indexOf(o) === i)

export default buildConfig({
  // The admin panel and media are served through the site at /admin and /cms-api (the site proxies
  // them here), so upload URLs and admin requests use the site's origin.
  serverURL: SERVER_URL,
  csrf: TRUSTED_ORIGINS,
  // /api on the site belongs to the Astro endpoints (/api/auth, /api/account).
  routes: { api: '/cms-api' },
  admin: {
    user: Users.slug,
    meta: { titleSuffix: ' · The Global Ledger admin' },
    components: {
      graphics: {
        Logo: '/components/admin/Logo',
        Icon: '/components/admin/Icon',
      },
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  // English is the main language; Hindi fields fall back to English until they are translated.
  localization: {
    locales: [
      { label: 'English', code: 'en' },
      { label: 'हिन्दी (Hindi)', code: 'hi' },
    ],
    defaultLocale: 'en',
    fallback: true,
  },
  collections: [Articles, Media, Users, Subscribers],
  globals: [Profile],
  editor: lexicalEditor(),
  secret: env('PAYLOAD_SECRET') || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: env('DATABASE_URL') || '',
    },
  }),
  // Emails (password reset) go through Resend when RESEND_API_KEY is set; without it Payload
  // prints them to the console, which is enough in dev.
  email: env('RESEND_API_KEY')
    ? resendAdapter({
        apiKey: env('RESEND_API_KEY') || '',
        defaultFromAddress: env('EMAIL_FROM') || 'onboarding@resend.dev',
        defaultFromName: 'The Global Ledger',
      })
    : undefined,
  sharp,
  plugins: [
    // Claude connects at /cms-api/mcp with a key from MCP → API Keys (see src/mcp.ts).
    ledgerMCP,
    // Uploads go to Neon Object Storage when a bucket is configured. Neon supplies standard
    // AWS_* credentials, which Payload can use through its S3-compatible adapter. Production
    // files load from the bucket's public URL; without these values they stay in media/ on disk.
    s3Storage({
      enabled: Boolean(env('NEON_STORAGE_BUCKET')),
      // Same database columns with or without object storage, so one set of migrations fits dev
      // and production.
      alwaysInsertFields: true,
      // The browser uploads straight to object storage, past Vercel's 4.5 MB request limit.
      // Configure the bucket's CORS rule for the public site (see the README).
      clientUploads: true,
      collections: {
        media: {
          disablePayloadAccessControl: true,
          generateFileURL: ({ filename, prefix }) =>
            `${(env('NEON_STORAGE_PUBLIC_URL') || '').replace(/\/$/, '')}/${prefix ? `${prefix}/` : ''}${filename}`,
        },
      },
      bucket: env('NEON_STORAGE_BUCKET') || '',
      config: {
        endpoint: env('AWS_ENDPOINT_URL_S3') || env('NEON_STORAGE_ENDPOINT') || '',
        region: env('AWS_REGION') || 'auto',
        // Put the bucket in the path (endpoint/ledger-media/file), not the hostname. Neon's certificate
        // covers *.storage.…neon.tech, one label deep, so ledger-media.br-….storage.…neon.tech fails TLS.
        forcePathStyle: true,
        credentials: {
          accessKeyId: env('AWS_ACCESS_KEY_ID') || env('NEON_STORAGE_ACCESS_KEY_ID') || '',
          secretAccessKey: env('AWS_SECRET_ACCESS_KEY') || env('NEON_STORAGE_SECRET_ACCESS_KEY') || '',
        },
      },
    }),
  ],
})
