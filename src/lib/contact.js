export const CONTACT = {
  phone: '09610000100',
  phoneDisplay: '09610-000100',
  email: 'support@paceandpulse.com',
  facebook: 'https://www.facebook.com/paceandpulsebd',
  instagram: 'https://www.instagram.com/paceandpulse',
  address: {
    en: 'Pace & Pulse Studio, Dhaka, Bangladesh',
    bn: 'পেস অ্যান্ড পালস স্টুডিও, ঢাকা, বাংলাদেশ',
  },
}

export function supportWhatsApp(text = 'Hello Pace & Pulse') {
  const digits = CONTACT.phone.replace(/\D/g, '')
  const international = digits.startsWith('880') ? digits : `880${digits.replace(/^0/, '')}`
  return `https://wa.me/${international}?text=${encodeURIComponent(text)}`
}
