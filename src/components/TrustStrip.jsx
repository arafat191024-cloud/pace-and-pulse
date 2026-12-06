import { RefreshCw, ShieldCheck, Truck } from 'lucide-react'
import { useLang } from '../context/LanguageContext'

const POINTS = [
  { icon: ShieldCheck, key: 'checkBefore' },
  { icon: RefreshCw, key: 'exchange' },
  { icon: Truck, key: 'fastDelivery' },
]

export default function TrustStrip() {
  const { t } = useLang()
  return (
    <section className="border-y border-line bg-white">
      <div className="mx-auto grid max-w-[1440px] gap-6 px-4 py-8 sm:grid-cols-3 md:px-8">
        {POINTS.map((point) => (
          <div key={point.key} className="flex items-center gap-3">
            <point.icon size={18} strokeWidth={1.5} className="shrink-0" />
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em]">{t(point.key)}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
