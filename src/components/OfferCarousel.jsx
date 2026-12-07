import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../context/LanguageContext'
import { useStore } from '../context/StoreContext'
import { unpackText } from '../lib/localeText'

export default function OfferCarousel() {
  const { banners } = useStore()
  const { t, lang } = useLang()
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const count = banners.length

  useEffect(() => {
    if (paused || count < 2) return undefined
    const timer = setInterval(() => setIndex((current) => (current + 1) % count), 4500)
    return () => clearInterval(timer)
  }, [paused, count])

  useEffect(() => {
    if (index >= count) setIndex(0)
  }, [index, count])

  if (!count) return null
  const slide = banners[index]
  const title = unpackText(slide.title, lang)
  const subtitle = unpackText(slide.subtitle, lang)

  function go(next) {
    setIndex((next + count) % count)
  }

  const body = (
    <div className="relative h-[185px] overflow-hidden bg-[#0B0B0B] md:h-[340px]">
      {banners.map((banner, bannerIndex) => (
        <img
          key={banner.id || banner.title}
          src={banner.image_url}
          alt=""
          className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 ${
            bannerIndex === index ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ))}
      <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/20 to-transparent" />
      <div className="relative flex h-full items-center px-14 md:px-16">
        <div className="max-w-md text-white">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/70">Pace & Pulse</p>
          <h2 className="mt-1 line-clamp-2 text-lg font-semibold uppercase tracking-tight md:text-3xl">{title}</h2>
          {subtitle && <p className="mt-1 line-clamp-2 text-xs text-white/85 md:text-sm">{subtitle}</p>}
          {slide.cta && <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.16em]">{t(slide.cta)}</p>}
        </div>
      </div>
    </div>
  )

  return (
    <section className="mx-auto mt-4 max-w-7xl px-4">
      <div className="relative overflow-hidden rounded-xl" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
        {slide.href ? (
          /^https?:\/\//i.test(slide.href) ? (
            <a href={slide.href}>{body}</a>
          ) : (
            <Link to={slide.href}>{body}</Link>
          )
        ) : (
          body
        )}
        {count > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous offer"
              onClick={() => go(index - 1)}
              className="absolute left-2 top-1/2 z-10 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-white/95 text-ink shadow-sm md:left-3 md:h-9 md:w-9"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              aria-label="Next offer"
              onClick={() => go(index + 1)}
              className="absolute right-2 top-1/2 z-10 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-white/95 text-ink shadow-sm md:right-3 md:h-9 md:w-9"
            >
              <ChevronRight size={16} />
            </button>
            <div className="absolute bottom-2 left-1/2 z-10 flex -translate-x-1/2 gap-1.5">
              {banners.map((banner, bannerIndex) => (
                <button
                  key={banner.id || bannerIndex}
                  type="button"
                  aria-label={`Offer ${bannerIndex + 1}`}
                  onClick={() => setIndex(bannerIndex)}
                  className={`h-1.5 w-1.5 rounded-full ${bannerIndex === index ? 'bg-white' : 'bg-white/50'}`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  )
}
