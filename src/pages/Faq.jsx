import { Link } from 'react-router-dom'
import FaqSection from '../components/FaqSection'
import { useLang } from '../context/LanguageContext'
import { usePageTitle } from '../lib/usePageTitle'

export default function Faq() {
  const { t } = useLang()
  usePageTitle(t('faq'))

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 md:py-16">
      <nav className="text-[11px] text-neutral-500">
        <Link to="/" className="hover:text-ink">
          {t('home')}
        </Link>
        <span> &gt; </span>
        <span className="text-ink">{t('faq')}</span>
      </nav>
      <p className="mt-8 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">Pace & Pulse</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">{t('faq')}</h1>
      <FaqSection />
    </article>
  )
}
