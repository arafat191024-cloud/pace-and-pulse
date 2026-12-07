import { useState } from 'react'
import { useLang } from '../context/LanguageContext'
import { FAQ } from '../data/faq'
import { CONTACT } from '../lib/contact'

export default function FaqSection({ heading = true }) {
  const { t, lang } = useLang()
  const [open, setOpen] = useState(0)

  return (
    <section className="border-t border-line bg-white">
      <div className="mx-auto max-w-3xl px-4 py-10">
        {heading && <h2 className="text-xl font-semibold tracking-tight">{t('faq')}</h2>}
        <div className="mt-4 divide-y divide-line border border-line">
          {FAQ.map((item, index) => {
            const expanded = open === index
            return (
              <div key={item.q.en}>
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setOpen(expanded ? -1 : index)}
                  className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left text-sm font-semibold"
                >
                  <span>{item.q[lang] || item.q.en}</span>
                  <span aria-hidden="true" className="text-neutral-400">
                    {expanded ? '–' : '+'}
                  </span>
                </button>
                {expanded && (
                  <div className="px-4 pb-4 text-sm leading-7 text-neutral-700">
                    <p>{item.a[lang] || item.a.en}</p>
                    {index === FAQ.length - 1 && (
                      <p className="mt-2 flex flex-col gap-1">
                        <a href={CONTACT.messenger} target="_blank" rel="noopener noreferrer" className="font-medium underline">
                          {t('messenger')}
                        </a>
                        {CONTACT.phones.map((phone) => (
                          <span key={phone.display} className="flex flex-wrap gap-3">
                            <a href={phone.whatsapp} target="_blank" rel="noopener noreferrer" className="font-medium underline">
                              WhatsApp: {phone.display}
                            </a>
                            <a href={phone.tel} className="font-medium underline">
                              {phone.display}
                            </a>
                          </span>
                        ))}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
