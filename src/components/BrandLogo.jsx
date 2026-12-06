import { useId } from 'react'

export default function BrandLogo({ variant = 'full', theme = 'light', className = '' }) {
  const rawId = useId().replace(/:/g, '')
  const gradientId = `pp-metal-${rawId}`
  const light = theme === 'light'
  const word = light ? 'text-white' : 'text-ink'
  const muted = light ? 'text-white/70' : 'text-neutral-500'

  return (
    <div className={`flex min-w-0 items-center gap-2.5 ${className}`}>
      <svg viewBox="0 0 64 64" className="h-9 w-9 shrink-0" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={light ? '#FFFFFF' : '#6E6E6E'} />
            <stop offset="100%" stopColor={light ? '#A3A3A3' : '#161616'} />
          </linearGradient>
        </defs>
        <g fill="none" stroke={`url(#${gradientId})`} strokeWidth="3.4" strokeLinejoin="miter">
          <path d="M16 54V10h16.2C44.2 10 44.2 32.2 32.2 32.2H16" />
          <path d="M27.5 54V17.5h15.2C54 17.5 54 40.2 42.7 40.2H27.5" />
          <path d="M16 32.2h8.5" opacity="0.95" />
        </g>
      </svg>
      <div className="min-w-0 leading-tight">
        <p className={`truncate text-[12px] font-semibold tracking-[0.2em] sm:text-[13px] ${word}`}>PACE & PULSE</p>
        {variant === 'full' ? (
          <>
            <p className={`mt-1 text-[9px] font-medium tracking-[0.14em] ${word}`}>STEP IN STYLE. LIVE ON TIME.</p>
            <p className={`mt-1 text-[8px] tracking-[0.16em] ${muted}`}>FOOTWEAR | WATCHES | LIFESTYLE</p>
          </>
        ) : (
          <p className={`hidden text-[8px] tracking-[0.14em] lg:block ${muted}`}>STEP IN STYLE. LIVE ON TIME.</p>
        )}
      </div>
    </div>
  )
}
