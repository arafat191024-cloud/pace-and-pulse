import { useLang } from '../context/LanguageContext'
import { CONTACT } from '../lib/contact'

const linkClass = 'mt-1 block hover:text-ink'

export default function ContactLines() {
  const { t, lang } = useLang()
  const address = CONTACT.address[lang] || CONTACT.address.en

  return (
    <div className="text-sm text-neutral-700">
      <p className="leading-6">{address}</p>
      <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">{t('phoneCall')}</p>
      {CONTACT.phones.map((phone) => (
        <a key={phone.tel} href={phone.tel} className={linkClass}>
          {phone.display}
        </a>
      ))}
      <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">WhatsApp</p>
      {CONTACT.phones.map((phone) => (
        <a key={phone.whatsapp} href={phone.whatsapp} target="_blank" rel="noopener noreferrer" className={linkClass}>
          WhatsApp: {phone.display}
        </a>
      ))}
      <a href={CONTACT.messenger} target="_blank" rel="noopener noreferrer" className={`${linkClass} mt-3`}>
        {t('messenger')}
      </a>
      <a href={CONTACT.facebook} target="_blank" rel="noopener noreferrer" className={linkClass}>
        {t('facebookPage')}
      </a>
    </div>
  )
}
