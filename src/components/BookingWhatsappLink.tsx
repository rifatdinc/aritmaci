import { buildWhatsappUrl } from '@/lib/types'
import type { ComponentProps } from 'react'

const messages = {
  kesif: 'Merhaba, ücretsiz keşif randevusu almak istiyorum.',
  bakim: 'Merhaba, filtre bakımı için randevu almak istiyorum.',
}

type Props = Omit<ComponentProps<'a'>, 'href' | 'target' | 'rel'> & {
  whatsappNumber: string
  service?: keyof typeof messages
}

export function BookingWhatsappLink({ whatsappNumber, service, children, ...props }: Props) {
  const text = service ? messages[service] : 'Merhaba, randevu almak istiyorum.'

  return (
    <a
      {...props}
      href={buildWhatsappUrl(whatsappNumber, text)}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
      <span className="sr-only"> (WhatsApp, yeni sekme)</span>
    </a>
  )
}
