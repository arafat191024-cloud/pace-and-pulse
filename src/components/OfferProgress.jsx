import { useCart } from '../context/CartContext'
import { useLang } from '../context/LanguageContext'
import { useStore } from '../context/StoreContext'

export default function OfferProgress() {
  const { subtotal } = useCart()
  const { settings } = useStore()
  const { t } = useLang()
  if (!settings?.threshold_enabled) return null
  const goal = Number(settings.threshold_amount) || 0
  if (goal <= 0) return null
  const unlocked = subtotal >= goal
  const progress = Math.min(100, (subtotal / goal) * 100)
  const remaining = Math.max(0, Math.round(goal - subtotal)).toLocaleString('en-US')

  return (
    <div className="relative mb-4 border border-amber-200 bg-amber-50 px-3 py-3">
      <p className={`pr-2 text-sm font-medium leading-5 ${unlocked ? 'text-emerald-800' : 'text-amber-950'}`}>
        {unlocked ? t('thresholdWon') : t('thresholdNeed', { amount: remaining })}
      </p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/80">
        <div
          className={`h-full rounded-full transition-all duration-500 ${unlocked ? 'bg-emerald-500' : 'bg-orange-500'}`}
          style={{ width: `${unlocked ? 100 : progress}%` }}
        />
      </div>
      <p className="mt-1 text-right text-[10px] text-amber-900/70">{t('termsApply')}</p>
    </div>
  )
}
