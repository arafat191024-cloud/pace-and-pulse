import { useState } from 'react'
import { useCart } from '../context/CartContext'
import { useLang } from '../context/LanguageContext'
import { lookupPromo } from '../lib/commerce'
import { formatBdt } from '../lib/format'

export default function PromoField({ subtotal }) {
  const { promo, setPromo, clearPromo } = useCart()
  const { t } = useLang()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const minGap = promo ? Math.max(0, Number(promo.min_order_amount || 0) - subtotal) : 0

  async function apply() {
    setError('')
    setPending(true)
    try {
      const result = await lookupPromo(code)
      if (result.error) {
        setError(t(result.error))
        return
      }
      setPromo(result.promo)
      setCode('')
    } finally {
      setPending(false)
    }
  }

  return (
    <div>
      {promo ? (
        <div className="flex items-center justify-between gap-3 border border-line px-3 py-2 text-sm">
          <span>{t('promoApplied', { code: promo.code })}</span>
          <button type="button" className="text-[11px] uppercase tracking-[0.14em]" onClick={clearPromo}>
            {t('remove')}
          </button>
        </div>
      ) : (
        <div className="flex gap-2">
          <input
            value={code}
            onChange={(event) => setCode(event.target.value.toUpperCase())}
            placeholder={t('promoPlaceholder')}
            className="min-w-0 flex-1 border border-line px-3 py-2 text-sm uppercase outline-none focus:border-ink"
          />
          <button type="button" onClick={apply} disabled={pending || !code.trim()} className="shrink-0 bg-ink px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-white disabled:opacity-40">
            {t('apply')}
          </button>
        </div>
      )}
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
      {promo && minGap > 0 && <p className="mt-2 text-xs text-neutral-600">{t('promoMin', { code: promo.code, amount: formatBdt(minGap) })}</p>}
    </div>
  )
}
