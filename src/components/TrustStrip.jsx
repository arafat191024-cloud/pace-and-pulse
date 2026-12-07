import { ShieldCheck, Truck } from 'lucide-react'
import { useLang } from '../context/LanguageContext'

const POINTS = [
  { icon: ShieldCheck, key: 'checkBefore' },
  { icon: Truck, key: 'fastDelivery' },
]

export default function TrustStrip() {
  const { t } = useLang()
  return (
    <section className="border-y border-line bg-white">
      <div className="mx-auto grid max-w-5xl grid-cols-2 items-stretch gap-4 px-4 py-8 sm:gap-8 md:px-8">
        {POINTS.map((point) => (
          <div key={point.key} className="flex flex-col items-center justify-center gap-2 px-1 text-center sm:flex-row sm:gap-3">
            <point.icon size={18} strokeWidth={1.5} className="shrink-0" />
            <p className="text-balance text-[11px] font-semibold uppercase leading-snug tracking-[0.12em]">{t(point.key)}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
