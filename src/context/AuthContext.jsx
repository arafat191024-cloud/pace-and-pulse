import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { bdPhone, isAdminEmail, phoneE164 } from '../lib/auth'
import { friendlyError, supabase } from '../lib/supabase'

const AuthContext = createContext(null)

const EMPTY_PROFILE = {
  full_name: '',
  phone: '',
  district: '',
  upazila: '',
  address: '',
  cart_json: [],
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(Boolean(supabase))
  const [profile, setProfile] = useState(null)
  const [profileReady, setProfileReady] = useState(false)
  const [profileCloud, setProfileCloud] = useState(false)
  const [profileUserId, setProfileUserId] = useState(null)
  const profileRef = useRef(null)
  profileRef.current = profile

  useEffect(() => {
    if (!supabase) return undefined
    let active = true
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setSession(data.session || null)
      setLoading(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next)
      setLoading(false)
    })
    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [])

  const user = session?.user || null

  useEffect(() => {
    if (!supabase || !user) {
      setProfile(null)
      setProfileReady(!user)
      setProfileCloud(false)
      setProfileUserId(null)
      return undefined
    }
    let active = true
    setProfileReady(false)
    supabase
      .from('customer_profiles')
      .select('id, full_name, phone, district, upazila, address, cart_json, updated_at')
      .eq('id', user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return
        if (error) {
          setProfile({ ...EMPTY_PROFILE })
          setProfileCloud(false)
          setProfileUserId(user.id)
          setProfileReady(true)
          return
        }
        setProfile(data ? { ...EMPTY_PROFILE, ...data, cart_json: Array.isArray(data.cart_json) ? data.cart_json : [] } : { ...EMPTY_PROFILE })
        setProfileCloud(true)
        setProfileUserId(user.id)
        setProfileReady(true)
      })
      .catch(() => {
        if (!active) return
        setProfile({ ...EMPTY_PROFILE })
        setProfileCloud(false)
        setProfileUserId(user.id)
        setProfileReady(true)
      })
    return () => {
      active = false
    }
  }, [user?.id])

  const value = useMemo(() => {
    async function signIn(email, password) {
      if (!supabase) return { error: 'Supabase is not configured.' }
      const result = await supabase.auth.signInWithPassword({ email: email.trim(), password })
      return { error: result.error ? friendlyError(result.error) : '', user: result.data.user }
    }

    async function signUp(email, password) {
      if (!supabase) return { error: 'Supabase is not configured.' }
      const result = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { emailRedirectTo: `${window.location.origin}/account` },
      })
      if (result.error) return { error: friendlyError(result.error), user: null, needsConfirm: false }
      return { error: '', user: result.data.user, needsConfirm: !result.data.session }
    }

    async function signInWithGoogle(returnTo = '/account') {
      if (!supabase) return { error: 'Supabase is not configured.' }
      const path = typeof returnTo === 'string' && returnTo.startsWith('/') ? returnTo : '/account'
      const result = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}${path}`, queryParams: { prompt: 'select_account' } },
      })
      if (result.error) {
        const text = /provider is not enabled|unsupported provider/i.test(result.error.message || '')
          ? 'Google sign-in is not switched on yet. Please use email and password for now.'
          : friendlyError(result.error)
        return { error: text }
      }
      return { error: '' }
    }

    async function signOut() {
      if (!supabase) return
      await supabase.auth.signOut()
      setProfile(null)
    }

    async function sendPhoneOtp(phone) {
      if (!supabase) return { error: 'Supabase is not configured.', fallback: true }
      const e164 = phoneE164(phone)
      if (!e164) return { error: 'Use an 11-digit number starting with 01.', fallback: false }
      const result = await supabase.auth.signInWithOtp({ phone: e164 })
      if (result.error) return { error: friendlyError(result.error), fallback: true }
      return { error: '', fallback: false }
    }

    async function verifyPhoneOtp(phone, token) {
      if (!supabase) return { error: 'Supabase is not configured.' }
      const e164 = phoneE164(phone)
      const result = await supabase.auth.verifyOtp({ phone: e164, token: token.trim(), type: 'sms' })
      if (result.error) return { error: friendlyError(result.error) }
      const nextUser = result.data.user
      if (nextUser) {
        await supabase.from('customer_profiles').upsert({
          id: nextUser.id,
          phone: bdPhone(phone),
          updated_at: new Date().toISOString(),
        })
      }
      return { error: '' }
    }

    async function saveProfile(partial) {
      if (!supabase || !user) return { error: '' }
      const current = profileRef.current || EMPTY_PROFILE
      const next = {
        id: user.id,
        full_name: partial.full_name ?? current.full_name ?? '',
        phone: partial.phone ?? current.phone ?? '',
        district: partial.district ?? current.district ?? '',
        upazila: partial.upazila ?? current.upazila ?? '',
        address: partial.address ?? current.address ?? '',
        cart_json: partial.cart_json ?? current.cart_json ?? [],
        updated_at: new Date().toISOString(),
      }
      const result = await supabase.from('customer_profiles').upsert(next)
      if (result.error) return { error: friendlyError(result.error) }
      setProfile(next)
      return { error: '' }
    }

    return {
      user,
      loading,
      profile,
      profileReady,
      profileCloud,
      profileUserId,
      isAdmin: isAdminEmail(user?.email),
      signIn,
      signUp,
      signInWithGoogle,
      signOut,
      sendPhoneOtp,
      verifyPhoneOtp,
      saveProfile,
    }
  }, [user, loading, profile, profileReady, profileCloud, profileUserId])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
