// Daily ping so the free Supabase project never gets paused for inactivity.
// Vercel Cron calls this once a day (see "crons" in vercel.json).
// Uses only the public URL + anon key that the site already has.
export default async function handler(req, res) {
  const base = process.env.VITE_SUPABASE_URL
  const key = process.env.VITE_SUPABASE_ANON_KEY
  if (!base || !key) return res.status(500).json({ ok: false, error: 'Supabase env missing' })
  try {
    const response = await fetch(`${base}/rest/v1/products?select=id&limit=1`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    })
    res.setHeader('Cache-Control', 'no-store')
    return res.status(response.ok ? 200 : 502).json({ ok: response.ok, status: response.status, at: new Date().toISOString() })
  } catch (error) {
    return res.status(502).json({ ok: false, error: String(error?.message || error) })
  }
}
