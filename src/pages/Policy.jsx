import { Link, useParams } from 'react-router-dom'
import { useLang } from '../context/LanguageContext'
import { useStore } from '../context/StoreContext'
import { policyBySlug } from '../data/policies'
import { CONTACT } from '../lib/contact'
import { DELIVERY_FEES, formatBdt } from '../lib/format'
import { usePageTitle } from '../lib/usePageTitle'

function text(block, lang) {
  return block?.[lang] || block?.en || ''
}

export default function Policy() {
  const { slug } = useParams()
  const { lang, t } = useLang()
  const { settings } = useStore()
  const policy = policyBySlug(slug)
  usePageTitle(policy ? text(policy.title, lang) : 'Policy')

  if (!policy) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="text-3xl font-semibold uppercase tracking-tight">{t('noPolicy')}</h1>
        <Link to="/" className="mt-6 inline-block text-sm underline">
          {t('backHome')}
        </Link>
      </div>
    )
  }

  const showDeliveryRates = policy.slug === 'delivery' || policy.slug === 'terms'
  const goal = Number(settings?.threshold_amount) || 0

  return (
    <article className="mx-auto max-w-3xl px-4 py-8">
      <nav className="text-[11px] text-neutral-500">
        <Link to="/" className="hover:text-ink">
          {t('home')}
        </Link>
        <span> &gt; </span>
        <span className="text-ink">{text(policy.title, lang)}</span>
      </nav>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight md:text-3xl">{text(policy.title, lang)}</h1>
      <p className="mt-3 text-sm leading-7 text-neutral-600">{text(policy.intro, lang)}</p>
      {showDeliveryRates && (
        <p className="mt-3 text-sm leading-7 text-neutral-700">
          {t('deliveryRates', {
            inside: formatBdt(DELIVERY_FEES.inside_dhaka),
            outside: formatBdt(DELIVERY_FEES.outside_dhaka),
            amount: formatBdt(goal || 0),
          })}
        </p>
      )}
      <ol className="mt-6 space-y-4">
        {policy.points.map((point, index) => (
          <li key={text(point.title, 'en')} className="border border-line p-4">
            <h2 className="text-sm font-semibold">
              {index + 1}. {text(point.title, lang)}
            </h2>
            <p className="mt-2 text-sm leading-7 text-neutral-700">{text(point.body, lang)}</p>
          </li>
        ))}
      </ol>
      <section className="mt-6 border border-line p-4">
        <h2 className="text-sm font-semibold">{t('contactUs')}</h2>
        <p className="mt-2 text-sm leading-7 text-neutral-700">{t('supportNote')}</p>
        <a href={CONTACT.facebook} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-medium underline">
          {t('facebookPage')}
        </a>
      </section>
    </article>
  )
}
