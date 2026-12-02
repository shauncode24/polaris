// When a source was last read, in the reader's own format.
export function syncedAt(iso) {
  return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}
