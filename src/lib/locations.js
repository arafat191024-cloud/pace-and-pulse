import { BD_DISTRICTS } from '../data/bdLocations'

export function zoneForDistrict(name) {
  return String(name || '').trim().toLowerCase() === 'dhaka' ? 'inside_dhaka' : 'outside_dhaka'
}

export function areasForDistrict(name) {
  const district = BD_DISTRICTS.find((item) => item.en.toLowerCase() === String(name || '').trim().toLowerCase())
  return district?.areas || []
}

export function formatAddress(order, lang = 'en') {
  const street = String(order?.address || '').trim()
  const district = BD_DISTRICTS.find((item) => item.en.toLowerCase() === String(order?.district || '').trim().toLowerCase())
  const area = district?.areas.find((item) => item.en.toLowerCase() === String(order?.upazila || '').trim().toLowerCase())
  const areaLabel = area ? (lang === 'bn' ? area.bn : area.en) : String(order?.upazila || '').trim()
  const districtLabel = district ? (lang === 'bn' ? district.bn : district.en) : String(order?.district || '').trim()
  return [street, areaLabel, districtLabel].filter(Boolean).join(', ')
}
