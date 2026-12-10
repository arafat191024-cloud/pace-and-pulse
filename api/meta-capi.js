// Vercel serverless function: forwards shop events to Meta Conversions API.
// Env vars (Vercel → Project → Settings → Environment Variables):
//   VITE_META_PIXEL_ID       Pixel / Dataset ID (also used by the browser)
//   META_CAPI_TOKEN          Conversions API access token (server only — never prefix with VITE_)
//   META_TEST_EVENT_CODE     optional, e.g. TEST12345 while testing in Events Manager
//   SUPABASE_SERVICE_ROLE_KEY optional — if set, Purchase events are checked against the real order

import { createHash } from 'node:crypto'

const ALLOWED = new Set(['PageView', 'ViewContent', 'AddToCart', 'InitiateCheckout', 'Purchase'])
const GRAPH_VERSION = process.env.META_GRAPH_VERSION || 'v23.0'

function sha(value) {
  const text = String(value || '').trim().toLowerCase()
  return text ? createHash('sha256').update(text).digest('hex') : undefined
}

function normalizePhone(value) {
  const digits = String(value || '').replace(/\D/g, '')
  if (/^01\d{9}$/.test(digits)) return `88${digits}`
  if (/^8801\d{9}$/.test(digits)) return digits
  return digits || ''
}

function readCookie(header, name) {
  const match = String(header || '').match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`))
  return match ? decodeURIComponent(match[1]) : undefined
}

function clean(object) {
  return Object.fromEntries(Object.entries(object).filter(([, value]) => value !== undefined && value !== ''))
}

async function verifiedPurchase(orderNumber) {
  const base = process.env.VITE_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!base || !key) return { checked: false }
  const url = new URL('/rest/v1/orders', base.replace(/\/$/, ''))
  url.searchParams.set('select', 'order_number,total_amount,created_at')
  url.searchParams.set('order_number', `eq.${orderNumber}`)
  url.searchParams.set('limit', '1')
  try {
    const response = await fetch(url, { headers: { apikey: key, authorization: `Bearer ${key}` } })
    if (!response.ok) return { checked: false }
    const rows = await response.json()
    const order = rows?.[0]
    if (!order) return { checked: true, order: null }
    const ageMs = Date.now() - new Date(order.created_at).getTime()
    if (Number.isFinite(ageMs) && ageMs > 60 * 60 * 1000) return { checked: true, order: null }
    return { checked: true, order }
  } catch {
    return { checked: false }
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false })

  const pixelId = process.env.VITE_META_PIXEL_ID
  const token = process.env.META_CAPI_TOKEN
  if (!pixelId || !token) return res.status(200).json({ ok: false, reason: 'not configured' })

  let body = req.body
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body)
    } catch {
      body = null
    }
  }
  if (!body || !ALLOWED.has(body.event_name) || typeof body.event_id !== 'string' || body.event_id.length > 120) {
    return res.status(400).json({ ok: false })
  }

  const customData = { ...(body.custom_data || {}) }
  if (body.event_name === 'Purchase') {
    const check = await verifiedPurchase(body.event_id)
    if (check.checked && !check.order) return res.status(200).json({ ok: false, reason: 'unknown order' })
    if (check.order) customData.value = Number(check.order.total_amount) || customData.value
    customData.order_id = body.event_id
  }
  customData.currency = 'BDT'

  const user = body.user || {}
  const nameParts = String(user.name || '').trim().split(/\s+/)
  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()
  const cookies = req.headers.cookie

  const userData = clean({
    client_ip_address: forwarded || req.socket?.remoteAddress,
    client_user_agent: req.headers['user-agent'],
    fbp: readCookie(cookies, '_fbp'),
    fbc: readCookie(cookies, '_fbc'),
    ph: user.phone ? [sha(normalizePhone(user.phone))] : undefined,
    fn: nameParts[0] ? [sha(nameParts[0])] : undefined,
    ln: nameParts.length > 1 ? [sha(nameParts[nameParts.length - 1])] : undefined,
    ct: user.district ? [sha(String(user.district).replace(/\s+/g, ''))] : undefined,
    country: [sha('bd')],
  })

  const payload = {
    data: [
      {
        event_name: body.event_name,
        event_time: Math.floor(Date.now() / 1000),
        event_id: body.event_id,
        action_source: 'website',
        event_source_url: typeof body.event_source_url === 'string' ? body.event_source_url.slice(0, 500) : undefined,
        user_data: userData,
        custom_data: body.event_name === 'PageView' ? undefined : customData,
      },
    ],
  }
  if (process.env.META_TEST_EVENT_CODE) payload.test_event_code = process.env.META_TEST_EVENT_CODE

  try {
    const response = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${pixelId}/events?access_token=${encodeURIComponent(token)}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const result = await response.json().catch(() => ({}))
    return res.status(200).json({ ok: response.ok, received: result.events_received })
  } catch {
    return res.status(200).json({ ok: false })
  }
}
