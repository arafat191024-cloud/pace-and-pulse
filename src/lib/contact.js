export const CONTACT = {
  phones: [
    { display: '01922427586', tel: 'tel:+8801922427586', whatsapp: 'https://wa.me/8801922427586' },
    { display: '01742787757', tel: 'tel:+8801742787757', whatsapp: 'https://wa.me/8801742787757' },
  ],
  facebook: 'https://www.facebook.com/paceandpulsebd',
  instagram: 'https://www.instagram.com/paceandpulsebd/',
  messenger: 'https://m.me/paceandpulsebd',
  address: {
    en: 'Pace & Pulse Studio, Dhaka, Bangladesh',
    bn: 'পেস অ্যান্ড পালস স্টুডিও, ঢাকা, বাংলাদেশ',
  },
}

export function supportWhatsApp(text = 'Hello Pace & Pulse') {
  const url = new URL(CONTACT.phones[0].whatsapp)
  if (text) url.searchParams.set('text', text)
  return url.toString()
}
