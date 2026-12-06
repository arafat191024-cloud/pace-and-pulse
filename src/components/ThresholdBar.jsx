import { useLang } from '../context/LanguageContext'
import { formatBdt } from '../lib/format'

export default function ThresholdBar({ quote }) {
  const { t } = useLang()
  if (!quote?.threshold?.threshold_enabled) return null
  const progress = Math.min(100, (quote.subtotal / quote.threshold.threshold_amount) * 100)

  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">{quote.threshold.threshold_title}</p>
      <div className="mt-2 h-1 bg-studio">
        <div className="h-full bg-ink transition-all" style={{ width: `${progress}%` }} />
      </div>
      <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.12em]">
        {quote.unlocked ? t('unlocked') : t('addMore', { amount: formatBdt(quote.remaining) })}
      </p>
    </div>
  )
}
