const PREVIEW_BOTS = [
  'facebookexternalhit',
  'facebot',
  'whatsapp',
  'twitterbot',
  'linkedinbot',
  'telegrambot',
  'discordbot',
]

export const config = {
  matcher: '/product/:path*',
}

export default async function middleware(request) {
  const agent = request.headers.get('user-agent') || ''
  if (!isPreviewBot(agent)) return

  const url = new URL(request.url)
  const slug = decodeURIComponent(url.pathname.split('/').filter(Boolean)[1] || '')
  if (!slug) return

  const product = await loadProduct(slug)
  if (!product) return

  const name = product.title || product.name || 'Pace & Pulse'
  const amount = formatTaka(salePrice(product))
  const title = `${name} — ${amount} | Pace & Pulse`
  const description = `${shortDescription(product.description)} • 100% Cash on Delivery across Bangladesh.`
  const image = firstImage(product.images)
  const html = renderPreview({ title, description, image, pageUrl: url.href })

  return new Response(html, {
    status: 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=300',
    },
  })
}

function isPreviewBot(agent) {
  const haystack = agent.toLowerCase()
  return PREVIEW_BOTS.some((bot) => haystack.includes(bot))
}

async function loadProduct(slug) {
  const base = process.env.VITE_SUPABASE_URL
  const key = process.env.VITE_SUPABASE_ANON_KEY
  if (!base || !key) return null

  const bySlug = await fetchProduct(base, key, 'slug', slug)
  if (bySlug) return bySlug
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(slug)) return null
  return fetchProduct(base, key, 'id', slug)
}

async function fetchProduct(base, key, column, value) {
  const endpoint = new URL('/rest/v1/products', base.replace(/\/$/, ''))
  endpoint.searchParams.set('select', 'id,title,slug,description,images,base_price,discount_price')
  endpoint.searchParams.set(column, `eq.${value}`)
  endpoint.searchParams.set('limit', '1')

  try {
    const response = await fetch(endpoint, {
      headers: {
        apikey: key,
        authorization: `Bearer ${key}`,
        accept: 'application/json',
      },
    })
    if (!response.ok) return null
    const rows = await response.json()
    return Array.isArray(rows) ? rows[0] || null : null
  } catch {
    return null
  }
}

function salePrice(product) {
  const base = Number(product.base_price)
  const discount = Number(product.discount_price)
  const hasBase = Number.isFinite(base) && base > 0
  const hasDiscount = Number.isFinite(discount) && discount > 0
  if (hasBase && hasDiscount && discount < base) return discount
  if (hasDiscount && !hasBase) return discount
  if (hasBase) return base
  return 0
}

function formatTaka(value) {
  return `৳${Math.round(Number(value) || 0).toLocaleString('en-US')}`
}

function shortDescription(value) {
  const text = String(value || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!text) return 'Shoes and watches from Pace & Pulse'
  if (text.length <= 140) return text
  return `${text.slice(0, 137).trim()}…`
}

function firstImage(images) {
  let list = images
  if (typeof list === 'string') {
    try {
      list = JSON.parse(list)
    } catch {
      list = [list]
    }
  }
  if (!Array.isArray(list)) return ''
  for (const item of list) {
    if (typeof item === 'string' && /^https?:\/\//i.test(item)) return item
    if (item && typeof item === 'object') {
      const url = item.url || item.image_url || item.src
      if (typeof url === 'string' && /^https?:\/\//i.test(url)) return url
    }
  }
  return ''
}

function renderPreview({ title, description, image, pageUrl }) {
  const imageTag = image ? `<meta property="og:image" content="${escapeHtml(image)}" />` : ''
  const twitterImage = image ? `<meta name="twitter:image" content="${escapeHtml(image)}" />` : ''
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(title)}</title>
    <meta property="og:type" content="product" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    ${imageTag}
    <meta property="og:url" content="${escapeHtml(pageUrl)}" />
    <meta name="twitter:card" content="summary_large_image" />
    ${twitterImage}
  </head>
  <body>
    <p>${escapeHtml(title)}</p>
  </body>
</html>`
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}
