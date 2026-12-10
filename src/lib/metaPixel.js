// Meta (Facebook) Pixel + Conversions API helper.
// Browser events go through fbq; the same event is mirrored to /api/meta-capi
// with the same event_id so Meta deduplicates them.

const PIXEL_ID = import.meta.env.VITE_META_PIXEL_ID
let started = false

export function pixelEnabled() {
  return Boolean(PIXEL_ID) && typeof window !== 'undefined'
}

function isAdminPath() {
  return window.location.pathname.startsWith('/admin')
}

export function initPixel() {
  if (!pixelEnabled() || started) return
  started = true
  /* eslint-disable */
  !(function (f, b, e, v, n, t, s) {
    if (f.fbq) return
    n = f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments)
    }
    if (!f._fbq) f._fbq = n
    n.push = n
    n.loaded = !0
    n.version = '2.0'
    n.queue = []
    t = b.createElement(e)
    t.async = !0
    t.src = v
    s = b.getElementsByTagName(e)[0]
    s.parentNode.insertBefore(t, s)
  })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js')
  /* eslint-enable */
  window.fbq('init', PIXEL_ID)
}

function newEventId(name) {
  const random = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`
  return `${name}-${random}`
}

/**
 * Track one event in the browser Pixel and on the server (Conversions API).
 * @param {string} name   Standard event name (PageView, ViewContent, AddToCart, InitiateCheckout, Purchase)
 * @param {object} data   custom_data: value, currency, content_ids, contents, num_items, content_name, content_type
 * @param {object} extra  { eventId, user: { phone, name, district } }
 */
export function trackEvent(name, data = {}, extra = {}) {
  if (!pixelEnabled() || isAdminPath()) return
  initPixel()
  const eventId = extra.eventId || newEventId(name)
  const custom = { currency: 'BDT', ...data }

  try {
    if (name === 'PageView') window.fbq('track', 'PageView', {}, { eventID: eventId })
    else window.fbq('track', name, custom, { eventID: eventId })
  } catch {
    // Pixel blocked (ad blocker) — the server event still goes out.
  }

  try {
    fetch('/api/meta-capi', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        event_name: name,
        event_id: eventId,
        event_source_url: window.location.href,
        custom_data: name === 'PageView' ? {} : custom,
        user: extra.user || null,
      }),
    }).catch(() => {})
  } catch {
    // Never break the shop because of tracking.
  }
}

export function contentsFor(items) {
  return {
    content_ids: items.map((item) => String(item.productId)),
    contents: items.map((item) => ({ id: String(item.productId), quantity: item.quantity, item_price: item.unitPrice })),
    num_items: items.reduce((sum, item) => sum + item.quantity, 0),
    content_type: 'product',
  }
}
