import {
  bookingHours,
  bookingServices,
  bookingSlot,
  bookingStatuses,
  isBookingDate,
  normalizeBookingPhone,
  normalizeBookingReference,
} from '@/lib/booking'
import { randomBytes } from 'node:crypto'
import { ValidationError, type CollectionConfig } from 'payload'

const staff = ({ req }: { req: { user?: unknown } }) => Boolean(req.user)

export const Appointments: CollectionConfig = {
  slug: 'appointments',
  labels: { singular: 'Randevu', plural: 'Randevular' },
  admin: {
    group: 'Müşteri Talepleri',
    useAsTitle: 'reference',
    defaultColumns: ['visitDate', 'visitTime', 'service', 'status', 'fullName', 'phone'],
    description:
      'Ziyaret öncesi müşteriyi arayın ve durumu güncelleyin. İptal edilen saat yeniden açılır.',
  },
  defaultSort: ['-visitDate', 'visitTime'],
  access: { create: staff, read: staff, update: staff, delete: staff },
  hooks: {
    beforeChange: [
      async ({ data, originalDoc, req }) => {
        const visitDate = data.visitDate ?? originalDoc?.visitDate
        const visitTime = data.visitTime ?? originalDoc?.visitTime
        const status = data.status ?? originalDoc?.status
        const slotKey = status === 'iptal' ? null : bookingSlot(visitDate, visitTime)

        if (req.user && slotKey && slotKey !== originalDoc?.slotKey) {
          const occupied = await req.payload.count({
            collection: 'appointments',
            where: { slotKey: { equals: slotKey } },
            req,
          })
          if (occupied.totalDocs) {
            throw new ValidationError({
              errors: [{ path: 'visitTime', message: 'Bu tarih ve saatte bir randevu zaten var.' }],
            })
          }
        }

        return {
          ...data,
          reference:
            originalDoc?.reference ||
            data.reference ||
            normalizeBookingReference(`AR${randomBytes(8).toString('hex')}`),
          ...(typeof data.phone === 'string' && {
            phone: normalizeBookingPhone(data.phone) || data.phone,
          }),
          slotKey,
        }
      },
    ],
  },
  fields: [
    {
      name: 'reference',
      type: 'text',
      label: 'Takip kodu',
      unique: true,
      admin: {
        readOnly: true,
        position: 'sidebar',
        description: 'Kaydedildiğinde otomatik oluşur.',
      },
    },
    { name: 'slotKey', type: 'text', unique: true, admin: { hidden: true } },
    {
      name: 'status',
      type: 'select',
      label: 'Durum',
      options: [...bookingStatuses],
      required: true,
      defaultValue: 'bekliyor',
      admin: { position: 'sidebar' },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'visitDate',
          type: 'text',
          label: 'Ziyaret tarihi',
          required: true,
          index: true,
          validate: (value: string | null | undefined) =>
            Boolean(value && isBookingDate(value)) ||
            'Tarihi YYYY-AA-GG biçiminde girin (ör. 2026-12-15).',
          admin: { width: '50%', placeholder: 'YYYY-AA-GG' },
        },
        {
          name: 'visitTime',
          type: 'select',
          label: 'Ziyaret saati (Türkiye)',
          options: [...bookingHours],
          required: true,
          admin: { width: '50%' },
        },
      ],
    },
    {
      name: 'service',
      type: 'select',
      label: 'Hizmet',
      options: bookingServices.map(({ value, label }) => ({ value, label })),
      required: true,
    },
    {
      type: 'row',
      fields: [
        {
          name: 'fullName',
          type: 'text',
          label: 'Ad soyad',
          required: true,
          maxLength: 100,
          admin: { width: '50%' },
        },
        {
          name: 'phone',
          type: 'text',
          label: 'Telefon',
          required: true,
          maxLength: 30,
          validate: (value: string | null | undefined) =>
            Boolean(value && normalizeBookingPhone(value)) ||
            'Geçerli bir Türkiye telefon numarası girin.',
          admin: { width: '50%' },
        },
      ],
    },
    { name: 'district', type: 'text', label: 'İl / ilçe', required: true, maxLength: 100 },
    { name: 'note', type: 'textarea', label: 'Müşteri notu', maxLength: 500 },
    { name: 'staffNote', type: 'textarea', label: 'Ekip notu', maxLength: 1500 },
  ],
}
