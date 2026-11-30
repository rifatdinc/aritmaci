import config from '@/payload.config'
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import type { BookingState, LookupState } from './actions'

type FormPath = '/randevu' | '/randevu/sorgula'
const cookieName = (path: FormPath) =>
  path === '/randevu' ? 'aritman_book_result' : 'aritman_lookup_result'

async function resultKey() {
  return createHash('sha256')
    .update(`aritman-booking-result:${(await config).secret}`)
    .digest()
}

export async function redirectWithBookingState(path: FormPath, state: BookingState | LookupState) {
  const nonce = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', await resultKey(), nonce)
  cipher.setAAD(Buffer.from(path))
  const expiresAt = Date.now() + 180_000
  const body = Buffer.concat([
    cipher.update(JSON.stringify({ state, expiresAt }), 'utf8'),
    cipher.final(),
  ])
  const encoded = Buffer.concat([nonce, cipher.getAuthTag(), body]).toString('base64url')
  const jar = await cookies()
  jar.set(cookieName(path), encoded, {
    path,
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 180,
  })
  redirect(`${path}?sonuc=1`)
}

export async function readBookingState(path: '/randevu'): Promise<BookingState | undefined>
export async function readBookingState(path: '/randevu/sorgula'): Promise<LookupState | undefined>
export async function readBookingState(path: FormPath) {
  const encoded = (await cookies()).get(cookieName(path))?.value
  if (!encoded || encoded.length > 4050) return

  try {
    const buffer = Buffer.from(encoded, 'base64url')
    const decipher = createDecipheriv('aes-256-gcm', await resultKey(), buffer.subarray(0, 12))
    decipher.setAAD(Buffer.from(path))
    decipher.setAuthTag(buffer.subarray(12, 28))
    const value = Buffer.concat([decipher.update(buffer.subarray(28)), decipher.final()])
    const { state, expiresAt } = JSON.parse(value.toString('utf8'))
    if (Date.now() < expiresAt) return state
  } catch {
    // Expired or invalid result cookies are treated as a fresh form.
  }
}
