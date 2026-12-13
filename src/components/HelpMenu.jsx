import { MessageCircle, Phone, Send } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useLang } from '../context/LanguageContext'
import { CONTACT } from '../lib/contact'

const item = 'flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-ink transition hover:bg-neutral-50'

export default function HelpMenu() {
  const { t } = useLang()
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const primary = CONTACT.phones[0]
  const secondary = CONTACT.phones[1]

  useEffect(() => {
    if (!open) return undefined
    function close(event) {
      if (!rootRef.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])

  return (
    <div ref={rootRef} className="help-fab no-print fixed bottom-5 right-5 z-50 flex flex-col items-end transition-[bottom] duration-200">
      {open && (
        <div className="mb-3 w-64 rounded-2xl border border-neutral-200 bg-white p-2 shadow-xl">
          <a href={CONTACT.messenger} target="_blank" rel="noopener noreferrer" className={item}>
            <Send size={16} strokeWidth={1.75} className="shrink-0 text-neutral-500" aria-hidden="true" />
            {t('messengerName')}
          </a>
          <a href={primary.whatsapp} target="_blank" rel="noopener noreferrer" className={item}>
            <MessageCircle size={16} strokeWidth={1.75} className="shrink-0 text-neutral-500" aria-hidden="true" />
            {t('whatsappChat')}
          </a>
          <div className="rounded-xl px-3 py-2.5">
            <p className="flex items-center gap-2.5 text-sm">
              <Phone size={16} strokeWidth={1.75} className="shrink-0 text-neutral-500" aria-hidden="true" />
              {t('callSupport')}
            </p>
            <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 pl-7 text-sm">
              <a href={primary.tel} className="whitespace-nowrap underline-offset-2 hover:underline">
                {primary.display}
              </a>
              <a href={secondary.tel} className="whitespace-nowrap underline-offset-2 hover:underline">
                {secondary.display}
              </a>
            </p>
          </div>
        </div>
      )}
      <button
        type="button"
        aria-expanded={open}
        aria-label={t('messageUs')}
        onClick={() => setOpen((current) => !current)}
        className="grid h-12 w-12 place-items-center rounded-full bg-ink text-white shadow-lg"
      >
        <MessageCircle size={20} strokeWidth={1.75} aria-hidden="true" />
      </button>
    </div>
  )
}
