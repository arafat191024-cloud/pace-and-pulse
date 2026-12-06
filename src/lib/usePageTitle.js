import { useEffect } from 'react'

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · Pace & Pulse` : 'Pace & Pulse'
  }, [title])
}
