import { normalizeBookingPhone } from '@/lib/booking'
import config from '@/payload.config'
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'

function quoteValue(body: Record<string, unknown>, name: string, limit: number) {
  const value = body[name]
  return typeof value === 'string' ? value.trim().slice(0, limit + 1) : ''
}

export async function POST(request: Request) {
  let body: unknown
  try {
    body = request.headers.get('content-type')?.includes('application/x-www-form-urlencoded')
      ? Object.fromEntries(await request.formData())
      : await request.json()
  } catch {
    return NextResponse.json({ error: 'Form verisi okunamadı.' }, { status: 400 })
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ error: 'Geçerli form verisi gönderin.' }, { status: 400 })
  }

  const input = body as Record<string, unknown>
  const fullName = quoteValue(input, 'fullName', 100)
  const phone = normalizeBookingPhone(quoteValue(input, 'phone', 30))
  const district = quoteValue(input, 'district', 100)
  const serviceType = quoteValue(input, 'serviceType', 200)
  const message = quoteValue(input, 'message', 1000)

  if (fullName.length < 2 || fullName.length > 100 || !phone) {
    return NextResponse.json(
      { error: 'Ad soyadınızı ve geçerli bir Türkiye telefon numarası girin.' },
      { status: 400 },
    )
  }
  if (district.length > 100 || serviceType.length > 200 || message.length > 1000) {
    return NextResponse.json({ error: 'Lütfen formdaki metinleri kısaltın.' }, { status: 400 })
  }

  try {
    const payload = await getPayload({ config })
    const created = await payload.create({
      collection: 'quote-requests',
      data: {
        fullName,
        phone,
        district,
        serviceType: serviceType || 'Genel Keşif / Bilgi Talebi',
        message,
        status: 'yeni',
      },
    })
    return NextResponse.json(
      {
        ok: true,
        id: created.id,
        message: 'Talebiniz alındı. Ekibimiz sizi arayacak.',
      },
      { status: 201 },
    )
  } catch (cause) {
    console.error('Quote request failed', cause instanceof Error ? cause.name : '')
    return NextResponse.json(
      { error: 'Talep kaydedilemedi. Lütfen WhatsApp veya telefon ile ulaşın.' },
      { status: 500 },
    )
  }
}
