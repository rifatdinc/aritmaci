import path from 'node:path'
import type { CollectionConfig } from 'payload'

export const TestimonialPhotos: CollectionConfig = {
  slug: 'testimonial-photos',
  labels: {
    singular: 'Müşteri Yorumu Fotoğrafı',
    plural: 'Müşteri Yorumu Fotoğrafları',
  },
  admin: {
    group: 'Medya',
    description: 'Yorum fotoğrafları ve video kapakları, bağlı yorum yayındayken görünür.',
  },
  lockDocuments: false,
  access: {
    read: async ({ req }) => {
      if (req.user) return true

      const { docs } = await req.payload.find({
        collection: 'testimonials',
        req,
        overrideAccess: false,
        where: { poster: { exists: true } },
        select: { poster: true },
        depth: 0,
        pagination: false,
      })
      const ids = docs.flatMap(({ poster }) => (typeof poster === 'number' ? [poster] : []))
      return ids.length ? { id: { in: ids } } : false
    },
  },
  fields: [{ name: 'alt', type: 'text', label: 'Görsel açıklaması', required: true }],
  upload: {
    staticDir: path.resolve('media', 'testimonial-photos'),
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    resizeOptions: { width: 960, height: 960, fit: 'inside', withoutEnlargement: true },
    modifyResponseHeaders: ({ headers }) => {
      headers.set('Cache-Control', 'private, no-store')
      return headers
    },
  },
}
