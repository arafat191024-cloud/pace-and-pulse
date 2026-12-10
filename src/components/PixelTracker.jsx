import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { initPixel, trackEvent } from '../lib/metaPixel'

// Sends a PageView on first load and on every route change.
export default function PixelTracker() {
  const location = useLocation()

  useEffect(() => {
    initPixel()
  }, [])

  useEffect(() => {
    trackEvent('PageView')
  }, [location.pathname])

  return null
}
