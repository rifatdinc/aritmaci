import type { CollectionConfig } from 'payload'
import path from 'node:path'

export const Testimonials: CollectionConfig = {
  slug: 'testimonials',
  labels: {
    singular: 'Müşteri Yorumu',
    plural: 'Müşteri Yorumları ve Saha Galerisi',
  },
  admin: {
    useAsTitle: 'author',
    group: 'İçerik Yönetimi',
    defaultColumns: ['author', 'kind', 'published', 'order'],
    description: 'Müşteri deneyimlerini, kurulum fotoğraflarını ve servis videolarını yayınlayın.',
  },
  hooks: {
    beforeValidate: [
      ({ data, operation }) => {
        if (data && (operation === 'create' || data.location !== undefined)) {
          data.location = data.location?.trim() ?? ''
        }
        return data
      },
    ],
  },
  access: {
    read: ({ req }) => (req.user ? true : { published: { equals: true } }),
  },
  upload: {
    staticDir: path.resolve('media', 'testimonials'),
    mimeTypes: ['video/mp4', 'video/webm'],
    filesRequiredOnCreate: false,
    modifyResponseHeaders: ({ headers }) => {
      headers.set('Cache-Control', 'private, no-store')
      return headers
    },
  },
  endpoints: [
    {
      path: '/:id/captions',
      method: 'get',
      handler: async (req) => {
        const id = Number(req.routeParams?.id)
        if (!Number.isSafeInteger(id) || id < 1) return new Response(null, { status: 404 })

        const review = await req.payload.findByID({
          collection: 'testimonials',
          id,
          req,
          overrideAccess: false,
          disableErrors: true,
          depth: 0,
          select: { captions: true },
        })

        if (!review?.captions) return new Response(null, { status: 404 })
        return new Response(review.captions.trim() + '\n', {
          headers: { 'Content-Type': 'text/vtt; charset=utf-8', 'Cache-Control': 'no-store' },
        })
      },
    },
  ],
  fields: [
    {
      name: 'kind',
      label: 'İçerik türü',
      type: 'select',
      required: true,
      defaultValue: 'review',
      options: [
        { label: 'Müşteri yorumu', value: 'review' },
        { label: 'Saha galerisi', value: 'field' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'published',
      type: 'checkbox',
      label: 'Yayınla',
      defaultValue: false,
      admin: { position: 'sidebar' },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'author',
          type: 'text',
          label: 'Müşteri adı veya galeri başlığı',
          required: true,
          admin: { width: '50%' },
        },
        {
          name: 'location',
          type: 'text',
          label: 'İlçe / Şehir',
          admin: { width: '50%', placeholder: 'Örn: Gölcük / Kocaeli' },
        },
      ],
    },
    {
      name: 'productName',
      type: 'text',
      label: 'Sistem veya hizmet',
      required: true,
      admin: { placeholder: 'Örn: 5 Aşamalı Evsel RO Sistemi' },
    },
    {
      name: 'quote',
      type: 'textarea',
      label: 'Yorum veya görsel açıklaması',
      required: true,
    },
    {
      name: 'poster',
      type: 'upload',
      relationTo: 'testimonial-photos',
      label: 'Fotoğraf veya video kapağı',
    },
    {
      name: 'captions',
      type: 'textarea',
      label: 'Video altyazısı (WebVTT)',
      admin: { description: 'Türkçe altyazının WEBVTT ile başlayan metnini buraya yapıştırın.' },
      validate: (value: string | null | undefined) =>
        !value?.trim() ||
        (/^WEBVTT\r?\n/.test(value.trim()) && value.includes('-->')) ||
        'Geçerli bir WebVTT altyazısı girin.',
    },
    {
      type: 'row',
      fields: [
        {
          name: 'rating',
          type: 'number',
          label: 'Puan (1–5)',
          min: 1,
          max: 5,
          admin: { width: '33%', condition: (data) => data.kind !== 'field' },
        },
        {
          name: 'verified',
          type: 'checkbox',
          label: 'Doğrulanmış Kurulum',
          defaultValue: false,
          admin: { width: '33%', condition: (data) => data.kind !== 'field' },
        },
        {
          name: 'order',
          type: 'number',
          label: 'Sıralama',
          defaultValue: 10,
          admin: { width: '34%' },
        },
      ],
    },
  ],
}
