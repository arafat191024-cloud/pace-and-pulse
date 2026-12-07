import { Home, ShoppingBag, Store, Truck } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useLang } from '../context/LanguageContext'

export default function MobileNav() {
  const { t } = useLang()
  const { count } = useCart()
  const item = 'grid min-w-0 flex-1 place-items-center gap-1 py-2 text-[10px] uppercase tracking-[0.12em]'

  return (
    <nav className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-[#0B0B0B] text-white md:hidden">
      <div className="mx-auto flex max-w-md">
        <NavLink to="/" end className={({ isActive }) => `${item} ${isActive ? 'text-white' : 'text-white/55'}`}>
          <Home size={16} />
          {t('home')}
        </NavLink>
        <NavLink to="/shop/all" className={({ isActive }) => `${item} ${isActive ? 'text-white' : 'text-white/55'}`}>
          <Store size={16} />
          {t('shop')}
        </NavLink>
        <NavLink to="/track-order" className={({ isActive }) => `${item} ${isActive ? 'text-white' : 'text-white/55'}`}>
          <Truck size={16} />
          {t('track')}
        </NavLink>
        <NavLink to="/cart" className={({ isActive }) => `${item} ${isActive ? 'text-white' : 'text-white/55'}`}>
          <span className="relative">
            <ShoppingBag size={16} />
            {count > 0 && (
              <span className="absolute -right-2 -top-2 grid min-w-3.5 place-items-center rounded-full bg-white px-1 text-[9px] leading-none text-[#0B0B0B]">
                {count}
              </span>
            )}
          </span>
          {t('bag')}
        </NavLink>
      </div>
    </nav>
  )
}
