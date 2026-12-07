import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { en } from '@payloadcms/translations/languages/en'
import { tr } from '@payloadcms/translations/languages/tr'
import path from 'path'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { Appointments } from './collections/Appointments'
import { Faqs } from './collections/Faqs'
import { HomeVideos } from './collections/HomeVideos'
import { Media } from './collections/Media'
import { Products } from './collections/Products'
import { QuoteRequests } from './collections/QuoteRequests'
import { References } from './collections/References'
import { TestimonialPhotos } from './collections/TestimonialPhotos'
import { Testimonials } from './collections/Testimonials'
import { Users } from './collections/Users'
import { BookingSettings } from './globals/BookingSettings'
import { SiteSettings } from './globals/SiteSettings'
import { ensureProductionSchema } from './migrations/ensureProductionSchema'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)
const secret = process.env.PAYLOAD_SECRET?.trim()

if (process.env.NODE_ENV === 'production' && (!secret || secret.length < 32)) {
  throw new Error('Set PAYLOAD_SECRET to a random value of at least 32 characters in production.')
}

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    meta: {
      titleSuffix: '— Aritman Yönetim Paneli',
    },
  },
  i18n: {
    fallbackLanguage: 'tr',
    supportedLanguages: { tr, en },
  },
  collections: [
    Products,
    References,
    Testimonials,
    TestimonialPhotos,
    Faqs,
    QuoteRequests,
    Appointments,
    Media,
    HomeVideos,
    Users,
  ],
  globals: [SiteSettings, BookingSettings],
  editor: lexicalEditor(),
  secret: secret || 'aritman-dev-secret-change-in-production',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: sqliteAdapter({
    busyTimeout: 5000,
    client: {
      url: process.env.DATABASE_URL || 'file:./data/aritman.db',
    },
  }),
  onInit: async ({ db }) => {
    if (process.env.NODE_ENV === 'production') await ensureProductionSchema(db)
  },
  sharp,
  plugins: [],
})
