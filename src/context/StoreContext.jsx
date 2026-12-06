import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { FALLBACK_BANNERS, FALLBACK_SETTINGS, loadBanners, loadSettings } from '../lib/commerce'

const StoreContext = createContext(null)

export function StoreProvider({ children }) {
  const [settings, setSettings] = useState(FALLBACK_SETTINGS)
  const [banners, setBanners] = useState(FALLBACK_BANNERS)

  const reload = useCallback(async () => {
    const [nextSettings, nextBanners] = await Promise.all([loadSettings(), loadBanners()])
    setSettings(nextSettings)
    setBanners(nextBanners)
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([loadSettings(), loadBanners()]).then(([nextSettings, nextBanners]) => {
      if (!active) return
      setSettings(nextSettings)
      setBanners(nextBanners)
    })
    return () => {
      active = false
    }
  }, [])

  const value = useMemo(() => ({ settings, banners, reload }), [settings, banners, reload])
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const context = useContext(StoreContext)
  if (!context) throw new Error('useStore must be used inside StoreProvider')
  return context
}
