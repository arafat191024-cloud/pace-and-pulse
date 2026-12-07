import { useState } from 'react'
import { useLang } from '../context/LanguageContext'
import { CONTACT } from '../lib/contact'

export default function HelpMenu() {
  const { t } = useLang()
  const [open, setOpen] = useState(false)
  const primary = CONTACT.phones[0]
  const secondary = CONTACT.phones[1]

  return (
    <div className="no-print fixed bottom-20 right-4 z-[35] md:bottom-6">
      {open && (
        <div className="mb-2 w-60 border border-line bg-white p-2 shadow-lg">
          <a href={CONTACT.messenger} target="_blank" rel="noopener noreferrer" className="block px-3 py-2 text-sm hover:bg-studio">
            {t('messenger')}
          </a>
          <a href={primary.whatsapp} target="_blank" rel="noopener noreferrer" className="block px-3 py-2 text-sm hover:bg-studio">
            WhatsApp: {primary.display}
          </a>
          <a href={primary.tel} className="block px-3 py-2 text-sm hover:bg-studio">
            {t('phoneCall')}: {primary.display}
          </a>
          <a href={secondary.tel} className="block px-3 py-2 text-sm hover:bg-studio">
            {t('phoneCall')}: {secondary.display}
          </a>
        </div>
      )}
      <button
        type="button"
        aria-expanded={open}
        aria-label={t('messageUs')}
        onClick={() => setOpen((current) => !current)}
        className="grid h-12 w-12 place-items-center bg-ink text-white shadow-lg"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true" fill="currentColor">
          <path d="M12 3C6.5 3 2 6.9 2 11.7c0 2.7 1.4 5.1 3.6 6.7L5 21l3.1-1.6c1.2.4 2.5.6 3.9.6 5.5 0 10-3.9 10-8.7S17.5 3 12 3Zm-3.2 9.4-2.4-2.5 4.6-2.1 2.3 2.5 2.4-2.5-4.6 2.1-2.3 2.5Z" />
        </svg>
      </button>
    </div>
  )
}
