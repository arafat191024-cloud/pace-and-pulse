import { useState } from 'react'
import { NavLink, Route, Routes } from 'react-router-dom'
import OffersPanel from '../components/admin/OffersPanel'
import OrdersPanel from '../components/admin/OrdersPanel'
import ProductsPanel from '../components/admin/ProductsPanel'
import SalesPanel from '../components/admin/SalesPanel'
import { useAuth } from '../context/AuthContext'
import { fieldClass } from '../lib/format'
import { usePageTitle } from '../lib/usePageTitle'

export default function Admin() {
  const { user, loading, isAdmin, signIn, signOut } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  usePageTitle('Admin')

  async function unlock(event) {
    event.preventDefault()
    setPending(true)
    setError('')
    const result = await signIn(email, password)
    setPending(false)
    if (result.error) setError(result.error)
  }

  if (loading) {
    return <p className="px-4 py-16 text-sm text-neutral-500">Checking admin session…</p>
  }

  if (!user) {
    return (
      <section className="mx-auto grid min-h-[70vh] max-w-sm place-items-center px-4 py-20">
        <form onSubmit={unlock} className="w-full">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">Pace & Pulse</p>
          <h1 className="mt-2 text-3xl font-semibold uppercase tracking-tight">Admin</h1>
          <label className="mt-6 block">
            <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500">Email</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={fieldClass}
              autoComplete="username"
              required
              autoFocus
            />
          </label>
          <label className="mt-4 block">
            <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500">Password</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={fieldClass}
              autoComplete="current-password"
              required
            />
          </label>
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={pending}
            className="mt-4 w-full bg-ink px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-white disabled:opacity-60"
          >
            {pending ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </section>
    )
  }

  if (!isAdmin) {
    return (
      <section className="mx-auto grid min-h-[70vh] max-w-md place-items-center px-4 py-20 text-center">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">Pace & Pulse</p>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight">Access Denied: Unauthorized Admin Account</h1>
          <p className="mt-3 text-sm text-neutral-600">{user.email}</p>
          <button type="button" onClick={signOut} className="mt-6 bg-ink px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-white">
            Sign Out
          </button>
        </div>
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-[1440px] px-4 py-10 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">Studio</p>
          <h1 className="mt-2 text-4xl font-semibold uppercase tracking-tight">Admin</h1>
        </div>
        <button type="button" className="text-xs uppercase tracking-[0.16em] text-neutral-500" onClick={signOut}>
          Logout
        </button>
      </div>
      <div className="mt-8 flex flex-wrap gap-2">
        {[
          ['/admin', 'Orders'],
          ['/admin/products', 'Products & Inventory'],
          ['/admin/offers', 'Offers & Promos'],
          ['/admin/sales', 'Sales & Profit'],
        ].map(([path, label]) => (
          <NavLink
            key={path}
            to={path}
            end={path === '/admin'}
            className={({ isActive }) =>
              `border px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] ${
                isActive ? 'border-ink bg-ink text-white' : 'border-line'
              }`
            }
          >
            {label}
          </NavLink>
        ))}
      </div>
      <div className="mt-8">
        <Routes>
          <Route index element={<OrdersPanel />} />
          <Route path="products" element={<ProductsPanel />} />
          <Route path="offers" element={<OffersPanel />} />
          <Route path="sales" element={<SalesPanel />} />
        </Routes>
      </div>
    </section>
  )
}
