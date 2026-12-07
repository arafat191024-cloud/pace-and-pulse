import { Link } from 'react-router-dom'
import { POLICIES } from '../data/policies'
import { useLang } from '../context/LanguageContext'
import { CONTACT, supportWhatsApp } from '../lib/contact'
import BrandLogo from './BrandLogo'

const LINKS = [
  ['/about', 'aboutUs'],
  ['/shop/all', 'shopAll'],
  ['/shop/shoes', 'shoes'],
  ['/shop/watches', 'watches'],
  ['/shop/combos', 'combos'],
  ['/track-order', 'trackTitle'],
  ['/cart', 'shoppingBag'],
]

function Social({ href, label, children }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="grid h-9 w-9 place-items-center border border-line text-ink"
    >
      {children}
    </a>
  )
}

export default function Footer() {
  const { t, lang } = useLang()
  const address = CONTACT.address[lang] || CONTACT.address.en

  return (
    <footer className="no-print border-t border-line">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <BrandLogo variant="full" theme="dark" />
          <p className="mt-4 text-sm leading-6 text-neutral-600">{t('footerTagline')}</p>
          <div className="mt-4 flex gap-2">
            <Social href={CONTACT.facebook} label="Facebook">
              <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true" fill="currentColor">
                <path d="M14 9h3V6h-3c-1.7 0-3 1.3-3 3v2H9v3h2v7h3v-7h2.6l.4-3H14V9c0-.6.4-1 1-1Z" />
              </svg>
            </Social>
            <Social href={CONTACT.instagram} label="Instagram">
              <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
                <rect x="4" y="4" width="16" height="16" rx="4" />
                <circle cx="12" cy="12" r="3.5" />
                <circle cx="17.2" cy="6.8" r="0.8" fill="currentColor" stroke="none" />
              </svg>
            </Social>
            <Social href={supportWhatsApp()} label="WhatsApp">
              <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true" fill="currentColor">
                <path d="M12.04 3C7.31 3 3.48 6.83 3.48 11.56c0 1.5.39 2.96 1.14 4.25L3 21l5.33-1.4a8.53 8.53 0 0 0 3.71.85h.01c4.73 0 8.56-3.83 8.56-8.56C20.6 6.83 16.77 3 12.04 3Zm4.95 12.13c-.2.58-1.18 1.1-1.64 1.16-.42.06-.96.08-1.55-.1-.36-.1-.82-.26-1.41-.51-2.48-1.07-4.1-3.57-4.22-3.74-.12-.16-1-1.33-1-2.54s.63-1.8.86-2.05c.22-.24.48-.3.64-.3h.46c.15 0 .35-.06.54.41.2.48.68 1.66.74 1.78.06.12.1.26.02.42-.08.16-.12.26-.24.4-.12.14-.25.31-.36.42-.12.12-.24.24-.1.47.14.24.62 1.02 1.33 1.66.92.82 1.69 1.07 1.93 1.19.24.12.38.1.52-.06.14-.16.6-.7.76-.94.16-.24.32-.2.54-.12.22.08 1.4.66 1.64.78.24.12.4.18.46.28.06.1.06.58-.14 1.16Z" />
              </svg>
            </Social>
          </div>
        </div>

        <div className="text-sm">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500">{t('quickLinks')}</p>
          <div className="mt-3 flex flex-col gap-2">
            {LINKS.map(([to, key]) => (
              <Link key={to} to={to} className="hover:text-ink">
                {t(key)}
              </Link>
            ))}
          </div>
        </div>

        <div className="text-sm">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500">{t('policies')}</p>
          <div className="mt-3 flex flex-col gap-2">
            {POLICIES.map((policy) => (
              <Link key={policy.slug} to={`/policy/${policy.slug}`} className="hover:text-ink">
                {policy.title[lang] || policy.title.en}
              </Link>
            ))}
          </div>
        </div>

        <div className="text-sm text-neutral-700">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500">{t('contactUs')}</p>
          <p className="mt-3 leading-6">{address}</p>
          <a href={`tel:${CONTACT.phone}`} className="mt-2 block hover:text-ink">
            {t('supportPhone')} {CONTACT.phoneDisplay}
          </a>
          <a href={supportWhatsApp()} target="_blank" rel="noreferrer" className="mt-1 block hover:text-ink">
            WhatsApp {CONTACT.phoneDisplay}
          </a>
          <a href={`mailto:${CONTACT.email}`} className="mt-1 block hover:text-ink">
            {CONTACT.email}
          </a>
          <a href={CONTACT.facebook} target="_blank" rel="noopener noreferrer" className="mt-1 block hover:text-ink">
            {t('facebookPage')}
          </a>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-4 text-[11px] uppercase tracking-[0.14em] text-neutral-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Pace & Pulse</p>
          <p className="font-semibold text-ink">{t('codNationwide')}</p>
        </div>
      </div>
    </footer>
  )
}
