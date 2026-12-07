export const ADMIN_EMAIL = 'ahariyan173@gmail.com'

export function isAdminEmail(email) {
  return String(email || '').trim().toLowerCase() === ADMIN_EMAIL
}

export function bdPhone(value) {
  let digits = String(value || '').replace(/\D/g, '')
  if (digits.startsWith('880')) digits = `0${digits.slice(3)}`
  return digits.slice(0, 11)
}

export function phoneE164(value) {
  const local = bdPhone(value)
  if (!/^01\d{9}$/.test(local)) return ''
  return `+880${local.slice(1)}`
}
