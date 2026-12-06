import { Link } from 'react-router-dom'
import { usePageTitle } from '../lib/usePageTitle'

export default function NotFound() {
  usePageTitle('Not found')
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-4xl font-semibold uppercase tracking-tight">Page not found</h1>
      <Link to="/" className="mt-6 inline-block bg-ink px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-white">
        Back home
      </Link>
    </div>
  )
}
