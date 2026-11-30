import { Badge } from '@/components/ui/badge'
import {
  bookingServices,
  bookingStatuses,
  formatBookingDate,
  type BookingReceipt,
} from '@/lib/booking'

export function BookingSummary({ receipt }: { receipt: BookingReceipt }) {
  return (
    <dl className="booking-summary">
      <div>
        <dt>Durum</dt>
        <dd>
          <Badge variant={receipt.status === 'iptal' ? 'outline' : 'secondary'}>
            {bookingStatuses.find(({ value }) => value === receipt.status)?.label}
          </Badge>
        </dd>
      </div>
      <div>
        <dt>Hizmet</dt>
        <dd>{bookingServices.find(({ value }) => value === receipt.service)?.label}</dd>
      </div>
      <div>
        <dt>Ziyaret</dt>
        <dd>
          {formatBookingDate(receipt.visitDate)} · {receipt.visitTime}
        </dd>
      </div>
    </dl>
  )
}
