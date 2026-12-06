import { Link } from 'react-router-dom'
import { useLang } from '../context/LanguageContext'

const CARDS = [
  {
    title: 'sneakers',
    href: '/shop/shoes?style=sneakers',
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1200&q=80',
  },
  {
    title: 'formals',
    href: '/shop/shoes?style=formal',
    image: 'https://images.unsplash.com/photo-1533867617858-e7b97e060509?auto=format&fit=crop&w=1200&q=80',
  },
  {
    title: 'chronographs',
    href: '/shop/watches',
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=80',
  },
  {
    title: 'comboSets',
    href: '/shop/combos',
    image: 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=1200&q=80',
  },
]

export default function CategoryShowcase() {
  const { t } = useLang()
  return (
    <section className="mx-auto max-w-[1440px] px-4 pb-4 pt-6 md:px-8 lg:pt-8">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-500">Edit</p>
      <h2 className="mt-2 text-3xl font-semibold uppercase tracking-tight">{t('categories')}</h2>
      <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
        {CARDS.map((card) => (
          <Link key={card.title} to={card.href} className="group relative aspect-[4/5] overflow-hidden bg-studio">
            <img
              src={card.image}
              alt=""
              className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
            <span className="absolute bottom-4 left-4 right-4 text-sm font-semibold uppercase tracking-[0.16em] text-white">
              {t(card.title)}
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}
