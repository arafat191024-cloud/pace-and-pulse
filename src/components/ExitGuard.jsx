import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'
import { useLang } from '../context/LanguageContext'

export default function ExitGuard() {
  const location = useLocation()
  const navigationType = useNavigationType()
  const { t } = useLang()
  const [open, setOpen] = useState(false)
  const openRef = useRef(false)
  const armed = useRef(false)
  const holding = useRef(false)
  const allowExit = useRef(false)
  const appStack = useRef([])
  const prevPath = useRef(location.pathname)

  useEffect(() => {
    openRef.current = open
  }, [open])

  useEffect(() => {
    if (appStack.current.length === 0) {
      appStack.current.push(location.pathname)
      prevPath.current = location.pathname
      return
    }
    if (navigationType === 'PUSH') appStack.current.push(location.pathname)
    else if (navigationType === 'REPLACE') appStack.current[appStack.current.length - 1] = location.pathname
    else if (navigationType === 'POP' && prevPath.current !== location.pathname) {
      appStack.current.pop()
      if (!appStack.current.length) appStack.current.push(location.pathname)
    }
    prevPath.current = location.pathname
  }, [location.key, location.pathname, navigationType])

  useEffect(() => {
    function onPop(event) {
      if (allowExit.current) return
      const path = window.location.pathname
      if (path !== '/') return
      if (event.state?.ppExitGuard) {
        armed.current = true
        return
      }
      if (appStack.current.length > 1) return
      if (holding.current || openRef.current) {
        allowExit.current = true
        holding.current = false
        setOpen(false)
        return
      }
      if (!armed.current) return
      armed.current = false
      holding.current = true
      setOpen(true)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  useEffect(() => {
    if (location.pathname !== '/') {
      armed.current = false
      return
    }
    if (open || holding.current || appStack.current.length > 1) return
    if (window.history.state?.ppExitGuard) {
      armed.current = true
      return
    }
    window.history.pushState({ ppExitGuard: true }, '', window.location.href)
    armed.current = true
  }, [location.key, location.pathname, open])

  function stay() {
    allowExit.current = false
    holding.current = false
    setOpen(false)
    window.history.pushState({ ppExitGuard: true }, '', window.location.href)
    armed.current = true
  }

  function leave() {
    allowExit.current = true
    holding.current = false
    armed.current = false
    setOpen(false)
    window.history.back()
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-black/45 p-4" onClick={stay}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="exit-guard-title"
        className="w-full max-w-sm bg-white p-5 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="exit-guard-title" className="text-lg font-semibold tracking-tight">
          {t('exitTitle')}
        </h2>
        <p className="mt-2 text-sm leading-6 text-neutral-600">{t('exitSubtitle')}</p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <button type="button" onClick={stay} className="bg-ink px-3 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-white">
            {t('exitStay')}
          </button>
          <button type="button" onClick={leave} className="border border-line px-3 py-3 text-xs font-semibold uppercase tracking-[0.12em]">
            {t('exitLeave')}
          </button>
        </div>
      </div>
    </div>
  )
}
