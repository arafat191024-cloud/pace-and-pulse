import { Link, useLocation } from 'react-router-dom'
import Invoice from '../components/Invoice'
import { useLang } from '../context/LanguageContext'
import { CONTACT } from '../lib/contact'
import { whatsAppLink } from '../lib/orders'
import { usePageTitle } from '../lib/usePageTitle'

function readOrder(state) {
  if (state?.order) return state.order
  try {
    return JSON.parse(sessionStorage.getItem('pp-last-order') || 'null')
  } catch {
    return null
  }
}

export default function OrderSuccess() {
  const location = useLocation()
  const order = readOrder(location.state)
  const { t } = useLang()
  usePageTitle(t('orderPlaced'))

  if (!order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="text-3xl font-semibold uppercase tracking-tight">{t('noReceipt')}</h1>
        <Link to="/" className="mt-6 inline-block bg-ink px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-white">
          {t('backHome')}
        </Link>
      </div>
    )
  }

  return (
    <section className="mx-auto max-w-3xl px-4 py-10 md:py-16">
      <div className="no-print">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">{t('orderPlaced')}</p>
        <h1 className="mt-2 text-4xl font-semibold uppercase tracking-tight">{t('thankYou')}</h1>
        <p className="mt-3 text-sm text-neutral-600">{t('pendingNote', { number: order.order_number })}</p>
      </div>
      <div className="mt-8">
        <Invoice order={order} />
      </div>
      <div className="no-print mt-6 grid gap-3 sm:grid-cols-3">
        <button type="button" onClick={() => window.print()} className="bg-ink px-4 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-white">
          {t('print')}
        </button>
        <a href={whatsAppLink(order)} target="_blank" rel="noreferrer" className="border border-ink px-4 py-3.5 text-center text-xs font-semibold uppercase tracking-[0.16em]">
          {t('confirmWhatsapp')}
        </a>
        <Link to="/shop/all" className="border border-line px-4 py-3.5 text-center text-xs font-semibold uppercase tracking-[0.16em]">
          {t('continue')}
        </Link>
      </div>
      <p className="no-print mt-4 text-sm text-neutral-600">
        {t('supportNote')}{' '}
        <a href={CONTACT.facebook} target="_blank" rel="noopener noreferrer" className="font-medium underline">
          {t('facebookPage')}
        </a>
      </p>
    </section>
  )
}
