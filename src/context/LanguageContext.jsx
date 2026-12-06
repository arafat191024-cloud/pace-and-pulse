import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { STRINGS } from '../i18n'

const LanguageContext = createContext(null)

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('pp-lang') === 'bn' ? 'bn' : 'en')

  useEffect(() => {
    localStorage.setItem('pp-lang', lang)
    document.documentElement.lang = lang === 'bn' ? 'bn' : 'en'
  }, [lang])

  const value = useMemo(() => {
    function t(key, vars) {
      let text = STRINGS[lang]?.[key] || STRINGS.en[key] || key
      if (vars) {
        Object.entries(vars).forEach(([name, replacement]) => {
          text = text.replaceAll(`{${name}}`, String(replacement))
        })
      }
      return text
    }
    return { lang, setLang, t }
  }, [lang])

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLang() {
  const context = useContext(LanguageContext)
  if (!context) throw new Error('useLang must be used inside LanguageProvider')
  return context
}
