import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import CartDrawer from './CartDrawer'
import ExitGuard from './ExitGuard'
import FaqSection from './FaqSection'
import Footer from './Footer'
import HelpMenu from './HelpMenu'
import MobileNav from './MobileNav'
import Navbar from './Navbar'

export default function Layout() {
  const location = useLocation()
  const admin = location.pathname.startsWith('/admin')

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])

  return (
    <div className="min-h-screen overflow-x-clip bg-white text-ink">
      <Navbar />
      <main className={admin ? '' : 'pb-16 md:pb-0'}>
        <Outlet />
      </main>
      {!admin && location.pathname !== '/faq' && <FaqSection />}
      {!admin && <Footer />}
      {!admin && <HelpMenu />}
      {!admin && <MobileNav />}
      <CartDrawer />
      <ExitGuard />
    </div>
  )
}
