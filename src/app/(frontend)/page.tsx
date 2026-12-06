import { ContactSection } from '@/components/ContactSection'
import { DeviceSelectorBar } from '@/components/DeviceSelectorBar'
import { FaqAccordion } from '@/components/FaqAccordion'
import { FilterCalculator } from '@/components/FilterCalculator'
import { FiltrationFlow } from '@/components/FiltrationFlow'
import { HeroSection } from '@/components/HeroSection'
import { InstallationGallery, ProductComparison, UsageScenarios } from '@/components/HomeSections'
import { HomeVideoSection } from '@/components/HomeVideoSection'
import { ProductCatalog } from '@/components/ProductCatalog'
import { ReferenceGrid } from '@/components/ReferenceGrid'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  getFaqs,
  getHomeVideo,
  getMediaUrl,
  getProducts,
  getReferences,
  getSiteSettings,
  getTestimonials,
} from '@/lib/cms'
import { getSiteOrigin, siteDescription, siteTitle, socialMetadata } from '@/lib/seo'
import { ArrowUpRight01Icon, CheckmarkCircle02Icon, StarIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'

const heroImageFallback = '/images/hero-kitchen.jpg'

const installationSteps = [
  {
    title: 'Yerinde su analizi',
    detail:
      'Şebeke suyunuzun sertliğini ve TDS değerini ölçer, tesisatınıza uygun kapasiteyi belirleriz.',
  },
  {
    title: 'Düzenli montaj',
    detail:
      'Musluğu bağlar, cihazı ve hortumları dolap içine yerleştiririz. Teslimden önce sızdırmazlığı kontrol ederiz.',
  },
  {
    title: 'Garanti ve bakım',
    detail:
      'Çıkış suyunu birlikte ölçer, filtre değişim aralıklarını paylaşırız. Cihazınız iki yıl garantilidir.',
  },
]

export async function generateMetadata(): Promise<Metadata> {
  const { heroImage } = await getSiteSettings()
  return {
    alternates: { canonical: '/' },
    ...socialMetadata({
      title: siteTitle,
      description: siteDescription,
      path: '/',
      image: {
        url: getMediaUrl(heroImage, heroImageFallback),
        alt:
          (typeof heroImage === 'object' && heroImage?.alt) || 'Mutfak tezgâhındaki arıtma musluğu',
      },
    }),
  }
}

export default async function HomePage() {
  const [settings, products, references, testimonials, faqs, video] = await Promise.all([
    getSiteSettings(),
    getProducts(),
    getReferences(),
    getTestimonials(),
    getFaqs(),
    getHomeVideo(),
  ])
  const homeProducts = products.slice(0, 4)
  const aboutHeading = settings.aboutHeading || 'Arıtman hakkında'
  const directory = references.filter(
    (ref) => !ref.image || typeof ref.image !== 'object' || !ref.image.url,
  )
  const featuredReferences = directory.filter((ref) => ref.featured)
  const homeReferences = (featuredReferences.length ? featuredReferences : directory).slice(0, 6)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: settings.companyName,
    url: new URL('/', getSiteOrigin()).href,
    telephone: settings.phoneDisplay,
    email: settings.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: settings.address,
      addressLocality: 'Gölcük',
      addressRegion: 'Kocaeli',
      addressCountry: 'TR',
    },
    areaServed: ['Kocaeli', 'Gölcük', 'Başiskele', 'İzmit', 'İstanbul'],
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <HeroSection
        settings={settings}
        heroImageUrl={getMediaUrl(settings.heroImage, heroImageFallback)}
      />

      <section id="urunler" className="page-section" aria-labelledby="products-heading">
        <div className="shell">
          <div className="section-heading">
            <div>
              <h2 id="products-heading">Su arıtma sistemleri</h2>
              <p>İçme suyu, kireç önleme ve filtre bakımı için çözümler.</p>
            </div>
            <Button variant="outline" asChild>
              <Link href="/urunler">
                Tüm ürünler <HugeiconsIcon icon={ArrowUpRight01Icon} size={18} aria-hidden="true" />
              </Link>
            </Button>
          </div>
          <ProductCatalog
            products={homeProducts}
            whatsappNumber={settings.whatsappNumber}
            showFilters={false}
          />
        </div>
      </section>

      <ProductComparison products={homeProducts} />
      <UsageScenarios products={products} />

      <section id="nasil-calisir" className="page-section" aria-labelledby="process-heading">
        <div className="shell process-layout">
          <div className="process-copy">
            <h2 id="process-heading">Keşiften montaja</h2>
            <p className="editorial-lead">
              İlk ölçümden filtre değişimine kadar süreç nasıl ilerliyor?
            </p>
            <Card className="process-card gap-0 py-0">
              <CardContent className="px-0">
                <ol className="installation-steps">
                  {installationSteps.map(({ title, detail }, index) => (
                    <li key={title}>
                      <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                      <div>
                        <h3>{title}</h3>
                        <p>{detail}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          </div>
          <figure className="process-photo">
            <Image
              src="/images/hero-navy-faucet.jpg"
              alt="Arıtma musluğundan cam bardağa dolan su"
              fill
              sizes="(min-width: 76rem) 460px, (min-width: 48rem) 40vw, calc(100vw - 32px)"
              className="object-cover"
            />
          </figure>
        </div>
      </section>

      {!!settings.stats?.length && (
        <section className="assurance-section" aria-labelledby="assurance-heading">
          <div className="shell assurance-layout">
            <h2 id="assurance-heading">Kurulum ve servis güvencesi</h2>
            <dl className="assurance-stats">
              {settings.stats.map(({ id, value, label }) => (
                <div key={id || label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      )}

      {video && <HomeVideoSection video={video} />}

      <div className="filtration-section">
        <div className="shell">
          <FiltrationFlow />
        </div>
      </div>

      <section
        id="cihaz-secimi"
        className="page-section chooser-section"
        aria-labelledby="chooser-heading"
      >
        <div className="shell">
          <div className="centered-heading">
            <h2 id="chooser-heading">Cihaz seçim rehberi</h2>
            <p>Kurulum yerini ve ihtiyacınızı seçip size uygun sistem önerisini görün.</p>
          </div>
          <DeviceSelectorBar products={products} whatsappNumber={settings.whatsappNumber} />
        </div>
      </section>

      <section className="page-section maintenance-section" aria-labelledby="maintenance-heading">
        <div className="shell maintenance-layout">
          <div className="maintenance-intro">
            <h2 id="maintenance-heading">Filtre bakımı ve servis</h2>
            <p>
              Cihazınızın bakım aralığını takip edin. Son filtre değişimi tarihinizle bir sonraki
              bakımı planlayabilirsiniz.
            </p>
            <Button asChild>
              <Link href="/randevu?hizmet=bakim">
                Servis saatlerini gör{' '}
                <HugeiconsIcon icon={ArrowUpRight01Icon} size={17} aria-hidden="true" />
              </Link>
            </Button>
          </div>
          <FilterCalculator />
        </div>
      </section>

      {!!homeReferences.length && (
        <section id="referanslar" className="page-section">
          <div className="shell">
            <div className="section-heading">
              <div>
                <h2>Kurumlar ve işletmeler</h2>
                <p>Kocaeli ve İstanbul’da çalıştığımız kurumlar ve işletmeler.</p>
              </div>
              <Button variant="outline" asChild>
                <Link href="/referanslar">
                  Tüm referanslar{' '}
                  <HugeiconsIcon icon={ArrowUpRight01Icon} size={18} aria-hidden="true" />
                </Link>
              </Button>
            </div>
            <ReferenceGrid references={homeReferences} showFilters={false} />
          </div>
        </section>
      )}

      <InstallationGallery references={references} />

      {testimonials.length > 0 && (
        <section className="reviews-section page-section">
          <div className="shell">
            <div className="section-heading">
              <h2>Müşterilerimiz ne diyor?</h2>
            </div>
            <div className="review-grid">
              {testimonials.map((review) => (
                <figure className="review-entry" key={review.id}>
                  <div
                    className="rating"
                    role="img"
                    aria-label={`5 üzerinden ${review.rating ?? 5} puan`}
                  >
                    {Array.from({ length: review.rating ?? 5 }, (_, index) => (
                      <HugeiconsIcon
                        key={index}
                        icon={StarIcon}
                        size={17}
                        fill="currentColor"
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  <blockquote>{review.quote}</blockquote>
                  <figcaption>
                    <strong>{review.author}</strong>
                    {review.verified && (
                      <HugeiconsIcon
                        icon={CheckmarkCircle02Icon}
                        size={16}
                        aria-label="Doğrulanmış kurulum"
                        role="img"
                      />
                    )}
                    <small>
                      {review.location} / {review.productName}
                    </small>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      <section
        id="hakkimizda"
        className="page-section about-section"
        aria-labelledby="about-heading"
      >
        <div className="shell about-layout">
          <h2 id="about-heading">{aboutHeading}</h2>
          <div className="about-copy">
            <p className="editorial-lead">{settings.aboutBody}</p>
            {settings.founderName && (
              <div className="about-founder">
                <div>
                  <h3>{settings.founderName}</h3>
                  {settings.founderRole && <p className="founder-role">{settings.founderRole}</p>}
                </div>
                {settings.founderBio && <p>{settings.founderBio}</p>}
              </div>
            )}
          </div>
        </div>
      </section>

      {faqs.length > 0 && (
        <section id="sss" className="page-section faq-section">
          <div className="shell faq-layout">
            <div>
              <h2>Sık sorulan sorular</h2>
              <Link href="/iletisim" className="text-link">
                Bize ulaşın <HugeiconsIcon icon={ArrowUpRight01Icon} size={17} aria-hidden="true" />
              </Link>
            </div>
            <FaqAccordion faqs={faqs} />
          </div>
        </section>
      )}

      <ContactSection settings={settings} />
    </>
  )
}
