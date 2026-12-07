import { Button } from '@/components/ui/button'
import type { Testimonial } from '@/payload-types'
import { CheckmarkCircle02Icon, StarIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import Image from 'next/image'
import Link from 'next/link'

export function TestimonialsSection({
  reviews,
  preview = false,
}: {
  reviews: Testimonial[]
  preview?: boolean
}) {
  if (!reviews.length) return null

  const visibleReviews = preview ? reviews.slice(0, 3) : reviews

  return (
    <section
      id="musteri-deneyimleri"
      className={preview ? 'shell page-section' : 'page-section'}
      aria-labelledby="testimonials-title"
    >
      <div className="section-heading">
        <h2 id="testimonials-title">Müşteri deneyimleri</h2>
        {preview && reviews.length > visibleReviews.length && (
          <Button variant="outline" asChild>
            <Link href="/referanslar#musteri-deneyimleri">Tüm müşteri deneyimleri</Link>
          </Button>
        )}
      </div>
      <div className="review-grid">
        {visibleReviews.map((review) => {
          const poster = typeof review.poster === 'object' ? review.poster : null
          const authorId = `testimonial-author-${review.id}`

          return (
            <figure className="review-entry" key={review.id}>
              {review.url ? (
                <video
                  {...{ loading: 'lazy' }}
                  aria-labelledby={authorId}
                  className="review-video"
                  controls
                  playsInline
                  preload="none"
                  width={640}
                  height={480}
                  poster={poster?.url ?? undefined}
                  src={review.url}
                >
                  {review.captions && (
                    <track
                      kind="captions"
                      src={`/api/testimonials/${review.id}/captions`}
                      srcLang="tr"
                      label="Türkçe"
                      default
                    />
                  )}
                  <a href={review.url}>Videoyu aç</a>
                </video>
              ) : poster?.url ? (
                <div className="review-photo">
                  <Image src={poster.url} alt={poster.alt} fill unoptimized />
                </div>
              ) : null}
              <div className="review-copy">
                {review.rating && (
                  <div
                    className="rating"
                    role="img"
                    aria-label={`5 üzerinden ${review.rating} puan`}
                  >
                    {Array.from({ length: review.rating }, (_, index) => (
                      <HugeiconsIcon
                        key={index}
                        icon={StarIcon}
                        size={17}
                        fill="currentColor"
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                )}
                <blockquote>{review.quote}</blockquote>
              </div>
              <figcaption>
                <strong id={authorId}>{review.author}</strong>
                {review.verified && (
                  <HugeiconsIcon
                    icon={CheckmarkCircle02Icon}
                    size={16}
                    aria-label="Doğrulanmış kurulum"
                    role="img"
                  />
                )}
                <small>{[review.location, review.productName].filter(Boolean).join(' · ')}</small>
              </figcaption>
            </figure>
          )
        })}
      </div>
    </section>
  )
}
