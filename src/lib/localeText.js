const SEP = '\u001e'

export function packText(english, bangla) {
  const en = String(english || '').trim()
  const bn = String(bangla || '').trim()
  if (!bn || bn === en) return en
  return `${en}${SEP}${bn}`
}

export function unpackText(value, lang) {
  const [english = '', bangla = ''] = String(value || '').split(SEP)
  if (lang === 'bn') return bangla.trim() || english.trim()
  return english.trim()
}
