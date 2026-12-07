import { Link } from 'react-router-dom'
import FaqSection from '../components/FaqSection'
import { useLang } from '../context/LanguageContext'
import { usePageTitle } from '../lib/usePageTitle'

export default function Faq() {
  const { t } = useLang()
  usePageTitle(t('faq'))

  return (
    <article>
      <div className="mx-auto max-w-3xl px-4 pt-8">
        <nav className="text-[11px] text-neutral-500">
          <Link to="/" className="hover:text-ink">
            {t('home')}
          </Link>
          <span> &gt; </span>
          <span className="text-ink">{t('faq')}</span>
        </nav>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">{t('faq')}</h1>
      </div>
      <FaqSection heading={false} />
    </article>
  )
}