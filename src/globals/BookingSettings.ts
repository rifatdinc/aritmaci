import { bookingHours, isBookingDate, isBookingHour } from '@/lib/booking'
import type { GlobalConfig } from 'payload'

export const BookingSettings: GlobalConfig = {
  slug: 'booking-settings',
  label: 'Randevu ayarları',
  admin: { group: 'Müşteri Talepleri' },
  access: { read: ({ req }) => Boolean(req.user), update: ({ req }) => Boolean(req.user) },
  fields: [
    {
      name: 'enabled',
      type: 'checkbox',
      label: 'Online randevu taleplerini aç',
      defaultValue: true,
      admin: { description: 'Kapatıldığında müşteriler mevcut randevularını takip edebilir.' },
    },
    {
      name: 'hours',
      type: 'text',
      label: 'Hafta içi ziyaret saatleri',
      required: true,
      defaultValue: bookingHours.join(', '),
      admin: {
        description:
          '09:00, 11:00, 14:00 ve 16:00 seçeneklerinden kullanacaklarınızı virgülle ayırın. Saatler Türkiye saatidir.',
      },
      validate: (value: string | null | undefined) =>
        Boolean(value?.split(',').every((hour) => isBookingHour(hour.trim()))) ||
        '09:00, 11:00, 14:00 veya 16:00 saatlerinden en az birini seçin.',
    },
    {
      name: 'closedDates',
      type: 'textarea',
      label: 'Kapalı tarihler',
      maxLength: 4000,
      admin: {
        description:
          'Her satıra bir tarih girin (YYYY-AA-GG). Yeni online taleplere uygulanır. Mevcut randevuları Randevular bölümünden yönetin.',
      },
      validate: (value: string | null | undefined) =>
        !value ||
        value.split(/\s+/).filter(Boolean).every(isBookingDate) ||
        'Her tarihi YYYY-AA-GG biçiminde ayrı satıra yazın.',
    },
  ],
}
