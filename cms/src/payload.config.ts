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
import { Users } from './collections/Users'
import { Profile } from './globals/Profile'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  // The public address of the site. The admin panel and media are served through it at /admin and
  // /cms-api (the site proxies them here), so upload URLs and admin requests use the site's origin.
  serverURL: process.env.PAYLOAD_PUBLIC_URL || 'http://localhost:4321',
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
  collections: [Articles, Media, Users],
  globals: [Profile],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
  }),
  // Emails (password reset) go through Resend when RESEND_API_KEY is set; without it Payload
  // prints them to the console, which is enough in dev.
  email: process.env.RESEND_API_KEY
    ? resendAdapter({
        apiKey: process.env.RESEND_API_KEY,
        defaultFromAddress: process.env.EMAIL_FROM || 'onboarding@resend.dev',
        defaultFromName: 'The Global Ledger',
      })
    : undefined,
  sharp,
  plugins: [
    // Uploads go to Cloudflare R2 when R2_BUCKET is set (production: Vercel's disk is wiped on
    // every deploy). Files are public and load straight from R2_PUBLIC_URL, not through the CMS.
    // Without it they stay in media/ on disk.
    s3Storage({
      enabled: Boolean(process.env.R2_BUCKET),
      // Same database columns with or without R2, so one set of migrations fits dev and production.
      alwaysInsertFields: true,
      // The browser uploads straight to R2, past Vercel's 4.5 MB request limit. Needs a CORS rule
      // on the bucket (see the README).
      clientUploads: true,
      collections: {
        media: {
          disablePayloadAccessControl: true,
          generateFileURL: ({ filename, prefix }) =>
            `${(process.env.R2_PUBLIC_URL || '').replace(/\/$/, '')}/${prefix ? `${prefix}/` : ''}${filename}`,
        },
      },
      bucket: process.env.R2_BUCKET || '',
      config: {
        endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
        region: 'auto',
        credentials: {
          accessKeyId: process.env.R2_ACCESS_KEY_ID || '',
          secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '',
        },
      },
    }),
  ],
})
