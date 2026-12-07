import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { useLang } from '../context/LanguageContext'
import { FAQ } from '../data/faq'
import { CONTACT } from '../lib/contact'

const pill =
  'inline-flex items-center rounded-full border border-line px-3 py-1.5 text-xs font-medium tracking-wide text-ink transition hover:border-ink'

export default function FaqSection() {
  const { t, lang } = useLang()
  const [open, setOpen] = useState(0)
  const whatsapp = CONTACT.phones[0]
  const call = CONTACT.phones[1]

  return (
    <div className="mt-8 divide-y divide-line border-y border-line">
      {FAQ.map((item, index) => {
        const expanded = open === index
        return (
          <div key={item.q.en}>
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setOpen(expanded ? -1 : index)}
              className="flex w-full items-center justify-between gap-6 py-5 text-left"
            >
              <span className="text-[15px] font-medium leading-6 tracking-tight">{item.q[lang] || item.q.en}</span>
              <ChevronDown
                size={18}
                strokeWidth={1.5}
                aria-hidden="true"
                className={`shrink-0 text-neutral-400 transition-transform duration-300 ${expanded ? 'rotate-180' : ''}`}
              />
            </button>
            <div
              className={`grid transition-[grid-template-rows] duration-300 ${expanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
            >
              <div className="overflow-hidden">
                <div className="pb-5 pr-8 text-sm leading-7 text-neutral-600">
                  <p>{item.a[lang] || item.a.en}</p>
                  {index === FAQ.length - 1 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      <a href={CONTACT.messenger} target="_blank" rel="noopener noreferrer" className={pill}>
                        {t('messenger')}
                      </a>
                      <a href={whatsapp.whatsapp} target="_blank" rel="noopener noreferrer" className={pill}>
                        WhatsApp: {whatsapp.display}
                      </a>
                      <a href={call.tel} className={pill}>
                        Call: {call.display}
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
