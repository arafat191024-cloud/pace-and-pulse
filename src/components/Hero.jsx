import { Link } from 'react-router-dom'

const HERO =
  'https://images.unsplash.com/photo-1556906781-9a412961c28c?auto=format&fit=crop&w=2000&q=80'

export default function Hero() {
  return (
    <section className="relative min-h-[88svh] bg-ink text-white">
      <img src={HERO} alt="" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/35 to-black/10" />
      <div className="relative mx-auto flex min-h-[88svh] max-w-[1440px] items-end px-4 pb-16 pt-28 md:px-8 md:pb-20">
        <div className="max-w-3xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/80">Dhaka — Shoes & Watches</p>
          <h1 className="mt-4 text-4xl font-semibold uppercase leading-[0.95] tracking-tight sm:text-6xl md:text-7xl">
            Elevate every step & second
          </h1>
          <p className="mt-5 max-w-md text-sm leading-6 text-white/80">
            Studio footwear and steel watches for the pace of the city. Cash on delivery across Bangladesh.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              to="/shop/shoes"
              className="inline-flex items-center justify-center bg-white px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-ink"
            >
              Shop Footwear
            </Link>
            <Link
              to="/shop/watches"
              className="inline-flex items-center justify-center border border-white px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-white"
            >
              Explore Watches
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
