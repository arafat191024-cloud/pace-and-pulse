import { useEffect, useRef, useState } from 'react'

// Mobile: swipeable, scroll-snapping strip with dots. Desktop: main photo + thumbnails.
// Only the first photo loads eagerly; the rest load lazily.
export default function ProductGallery({ images, name }) {
  const [active, setActive] = useState(0)
  const stripRef = useRef(null)

  const signature = images.join('|')
  useEffect(() => {
    setActive(0)
    if (stripRef.current) stripRef.current.scrollLeft = 0
  }, [signature])

  function onScroll(event) {
    const el = event.currentTarget
    const index = Math.round(el.scrollLeft / Math.max(1, el.clientWidth))
    if (index !== active) setActive(index)
  }

  function goTo(index) {
    setActive(index)
    const el = stripRef.current
    if (el) el.scrollTo({ left: index * el.clientWidth, behavior: 'smooth' })
  }

  if (!images.length) return <div className="aspect-square w-full bg-studio" />

  return (
    <div>
      {/* Mobile swiper */}
      <div className="relative md:hidden">
        <div
          ref={stripRef}
          onScroll={onScroll}
          className="-mx-4 flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {images.map((src, index) => (
            <div key={`${src}-${index}`} className="aspect-square w-full shrink-0 snap-center bg-studio">
              <img
                src={src}
                alt={index === 0 ? name : ''}
                width="800"
                height="800"
                loading={index === 0 ? 'eager' : 'lazy'}
                fetchPriority={index === 0 ? 'high' : 'auto'}
                decoding="async"
                className="h-full w-full object-contain"
              />
            </div>
          ))}
        </div>
        {images.length > 1 && (
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-white/80 px-2 py-1 backdrop-blur">
            {images.map((src, index) => (
              <button
                key={`${src}-dot-${index}`}
                type="button"
                aria-label={`Photo ${index + 1}`}
                onClick={() => goTo(index)}
                className={`h-1.5 rounded-full transition-all ${index === active ? 'w-4 bg-ink' : 'w-1.5 bg-ink/30'}`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Desktop */}
      <div className="hidden md:block">
        <div className="flex aspect-square max-h-[460px] w-full items-center justify-center overflow-hidden bg-studio">
          <img
            src={images[active] || images[0]}
            alt={name}
            width="800"
            height="800"
            fetchPriority="high"
            decoding="async"
            className="h-full w-full object-contain"
          />
        </div>
        {images.length > 1 && (
          <div className="mt-2 flex gap-2 overflow-x-auto">
            {images.map((src, index) => (
              <button
                key={`${src}-thumb-${index}`}
                type="button"
                aria-label={`Show photo ${index + 1}`}
                onClick={() => setActive(index)}
                className={`h-16 w-16 shrink-0 overflow-hidden bg-studio ${active === index ? 'ring-2 ring-ink' : 'opacity-70 hover:opacity-100'}`}
              >
                <img src={src} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
