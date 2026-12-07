import { MapPin, MessageCircle, Phone, Send } from 'lucide-react'
import { useLang } from '../context/LanguageContext'
import { CONTACT } from '../lib/contact'

const row = 'flex min-w-0 items-start gap-2.5 text-sm leading-5 text-neutral-700'
const icon = 'mt-0.5 shrink-0 text-neutral-400'

export default function ContactLines({ facebook = false }) {
  const { t, lang } = useLang()
  const address = CONTACT.address[lang] || CONTACT.address.en
  const whatsapp = CONTACT.phones[0]

  return (
    <div className="flex min-w-0 flex-col gap-2.5">
      <p className={row}>
        <MapPin size={15} strokeWidth={1.75} className={icon} aria-hidden="true" />
        <span>{address}</span>
      </p>
      {CONTACT.phones.map((phone) => (
        <a key={phone.tel} href={phone.tel} className={`${row} hover:text-ink`}>
          <Phone size={15} strokeWidth={1.75} className={icon} aria-hidden="true" />
          <span className="whitespace-nowrap">{phone.display}</span>
        </a>
      ))}
      <a href={whatsapp.whatsapp} target="_blank" rel="noopener noreferrer" className={`${row} hover:text-ink`}>
        <MessageCircle size={15} strokeWidth={1.75} className={icon} aria-hidden="true" />
        <span className="whitespace-nowrap">WhatsApp: {whatsapp.display}</span>
      </a>
      <a href={CONTACT.messenger} target="_blank" rel="noopener noreferrer" className={`${row} hover:text-ink`}>
        <Send size={15} strokeWidth={1.75} className={icon} aria-hidden="true" />
        <span>{t('messenger')}</span>
      </a>
      <a href={CONTACT.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className={`${row} hover:text-ink`}>
        <svg viewBox="0 0 24 24" className="mt-0.5 h-[15px] w-[15px] shrink-0 text-neutral-400" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.75">
          <rect x="4" y="4" width="16" height="16" rx="4" />
          <circle cx="12" cy="12" r="3.5" />
          <circle cx="17.2" cy="6.8" r="0.8" fill="currentColor" stroke="none" />
        </svg>
        <span>Instagram</span>
      </a>
      {facebook && (
        <a href={CONTACT.facebook} target="_blank" rel="noopener noreferrer" className="pl-[26px] text-sm text-neutral-700 hover:text-ink">
          {t('facebookPage')}
        </a>
      )}
    </div>
  )
}
