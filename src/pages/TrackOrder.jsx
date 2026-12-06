import { useState } from 'react'
import Invoice from '../components/Invoice'
import { useLang } from '../context/LanguageContext'
import { fieldClass } from '../lib/format'
import { searchOrders } from '../lib/orders'
import { usePageTitle } from '../lib/usePageTitle'

export default function TrackOrder() {
  const { t } = useLang()
  const [query, setQuery] = useState('')
  const [orders, setOrders] = useState([])
  const [error, setError] = useState('')
  const [searched, setSearched] = useState(false)
  const [pending, setPending] = useState(false)
  usePageTitle(t('trackTitle'))

  async function submit(event) {
    event.preventDefault()
    setPending(true)
    setError('')
    try {
      const result = await searchOrders(query)
      setOrders(result.orders)
      setError(result.error || '')
      setSearched(true)
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="mx-auto max-w-3xl px-4 py-10 md:px-8 md:py-14">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">{t('track')}</p>
      <h1 className="mt-2 text-4xl font-semibold uppercase tracking-tight">{t('trackTitle')}</h1>
      <p className="mt-3 text-sm text-neutral-600">{t('trackHint')}</p>
      <form onSubmit={submit} className="mt-6 flex gap-2">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="PP12345678 / 01XXXXXXXXX"
          className={fieldClass}
        />
        <button type="submit" disabled={pending || !query.trim()} className="shrink-0 bg-ink px-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-white disabled:opacity-40">
          {t('searchOrder')}
        </button>
      </form>
      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      {searched && !orders.length && !error && <p className="mt-6 text-sm text-neutral-500">{t('noOrders')}</p>}
      <div className="mt-8 space-y-8">
        {orders.map((order) => (
          <div key={order.order_number || order.id}>
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
              {t('status')}: {order.status || 'pending'}
            </p>
            <Invoice order={order} />
          </div>
        ))}
      </div>
    </section>
  )
}
