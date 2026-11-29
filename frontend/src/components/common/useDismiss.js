import { useEffect } from 'react'

// Closes a popup on Escape (returning focus to its button) or a click outside.
// `ref` wraps both the popup and the button that has aria-expanded.
export default function useDismiss(open, close, ref) {
  useEffect(() => {
    if (!open) return undefined
    const onPointer = (event) => {
      if (!ref.current?.contains(event.target)) close()
    }
    const onKey = (event) => {
      if (event.key !== 'Escape') return
      event.stopPropagation() // the popup closes, not whatever it sits in
      close()
      ref.current?.querySelector('[aria-expanded]')?.focus()
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey, true)
    }
  }, [open, close, ref])
}
