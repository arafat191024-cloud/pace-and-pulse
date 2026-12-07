import { Search, ShoppingBag, User } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useLang } from '../context/LanguageContext'
import BrandLogo from './BrandLogo'
import SearchModal from './SearchModal'

const LINKS = [
  ['/shop/all', 'all'],
  ['/shop/shoes', 'shoes'],
  ['/shop/watches', 'watches'],
  ['/shop/combos', 'combos'],
]

export default function Navbar() {
  const { count } = useCart()
  const { t, lang, setLang } = useLang()
  const [searchOpen, setSearchOpen] = useState(false)

  return (
    <>
      <header className="no-print sticky top-0 z-40 bg-[#0B0B0B] text-white">
        <div className="mx-auto flex max-w-[1440px] items-center gap-3 px-3 py-2.5 sm:px-5">
          <NavLink to="/" className="min-w-0 shrink" aria-label="Pace & Pulse">
            <BrandLogo variant="nav" theme="light" />
          </NavLink>
          <nav className="hidden min-w-0 flex-1 items-center gap-5 overflow-x-auto text-[11px] font-semibold uppercase tracking-[0.16em] text-white/55 md:flex [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {LINKS.map(([to, key]) => (
              <NavLink key={to} to={to} className={({ isActive }) => `shrink-0 ${isActive ? 'text-white' : 'hover:text-white'}`}>
                {t(key)}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <div className="mr-1 flex items-center text-[10px] font-semibold tracking-[0.12em]">
              <button type="button" onClick={() => setLang('en')} className={lang === 'en' ? 'text-white' : 'text-white/45'}>
                EN
              </button>
              <span className="px-1 text-white/30">|</span>
              <button type="button" onClick={() => setLang('bn')} className={lang === 'bn' ? 'text-white' : 'text-white/45'}>
                বাং
              </button>
            </div>
            <Link to="/account" aria-label={t('account')} className="flex h-10 items-center gap-1.5 px-1.5 text-[10px] font-semibold uppercase tracking-[0.12em]">
              <User size={16} />
              <span className="hidden sm:inline">{t('account')}</span>
            </Link>
            <button type="button" aria-label={t('search')} className="grid h-10 w-10 place-items-center" onClick={() => setSearchOpen(true)}>
              <Search size={18} />
            </button>
            <Link to="/cart" aria-label={`${t('bag')}, ${count}`} className="relative grid h-10 w-10 place-items-center">
              <ShoppingBag size={18} />
              {count > 0 && (
                <span className="absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-white px-1 text-[10px] leading-4 text-[#0B0B0B]">
                  {count}
                </span>
              )}
            </Link>
          </div>
        </div>
        <nav className="flex gap-4 overflow-x-auto px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/55 md:hidden [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {LINKS.map(([to, key]) => (
            <NavLink key={to} to={to} className={({ isActive }) => `shrink-0 ${isActive ? 'text-white' : ''}`}>
              {t(key)}
            </NavLink>
          ))}
        </nav>
      </header>
      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  )
}
