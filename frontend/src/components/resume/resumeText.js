// The model sometimes repeats the internal ids of the lines it was given.
const IDS = /['"]?\b(?:exp|proj)_[a-f0-9-]{32,36}_\d+['"]?/gi

export function withoutIds(text) {
  return (text ?? '')
    .replace(IDS, '')
    .replace(/\((?:\s|,)*\)/g, '') // brackets that held only ids
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,;:])/g, '$1')
    .replace(/,(?=[.,])/g, '')
    .trim()
}
