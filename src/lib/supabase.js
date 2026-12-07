import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = url && key ? createClient(url, key) : null

export function friendlyError(error) {
  const message = error?.message || 'Something went wrong.'
  const code = error?.code || error?.statusCode || ''
  if (code === '42501' || /permission denied/i.test(message)) {
    return 'Supabase blocked this request. Sign in as the store admin, or run supabase_auth_security.sql in the Supabase SQL editor.'
  }
  if (/Bucket not found|NoSuchBucket/i.test(message)) {
    return 'Create a public storage bucket named product-images, then upload again.'
  }
  if (/column .* does not exist|schema cache/i.test(message)) {
    return message
  }
  return message
}
