import { buildWhatsappUrl } from '@/lib/types'
import type { ComponentProps } from 'react'

const messages = {
  kesif: 'Merhaba, ücretsiz keşif hizmetiniz hakkında bilgi almak istiyorum.',
  bakim: 'Merhaba, filtre bakımı hakkında bilgi almak istiyorum.',
}

type Props = Omit<ComponentProps<'a'>, 'href' | 'target' | 'rel'> & {
  whatsappNumber: string
  service?: keyof typeof messages
}

export function WhatsappInfoLink({ whatsappNumber, service, children, ...props }: Props) {
  const text = service
    ? messages[service]
    : 'Merhaba, su arıtma sistemleriniz hakkında bilgi almak istiyorum.'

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
