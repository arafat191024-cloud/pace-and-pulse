import { Link } from 'react-router-dom'
import { useLang } from '../context/LanguageContext'
import BrandLogo from './BrandLogo'

export default function Footer() {
  const { t } = useLang()
  return (
    <footer className="no-print border-t border-line pb-4">
      <div className="mx-auto grid max-w-[1440px] gap-8 px-4 py-12 md:grid-cols-3 md:px-8">
        <div>
          <BrandLogo variant="full" theme="dark" />
          <p className="mt-4 max-w-xs text-sm leading-6 text-neutral-600">{t('footerBlurb')}</p>
        </div>
        <div className="text-sm">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500">{t('shop')}</p>
          <div className="mt-3 flex flex-col gap-2">
            <Link to="/shop/shoes">{t('shoes')}</Link>
            <Link to="/shop/watches">{t('watches')}</Link>
            <Link to="/shop/combos">{t('combos')}</Link>
            <Link to="/track-order">{t('trackTitle')}</Link>
          </div>
        </div>
        <div className="text-sm text-neutral-600">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500">{t('care')}</p>
          <p className="mt-3">{t('checkLine')}</p>
          <p className="mt-1">{t('exchangeLine')}</p>
          <p className="mt-1">{t('dhaka')}</p>
        </div>
      </div>
      <div className="border-t border-line px-4 py-4 text-center text-[11px] uppercase tracking-[0.16em] text-neutral-500 md:px-8">
        © {new Date().getFullYear()} Pace & Pulse
      </div>
    </footer>
  )
}
