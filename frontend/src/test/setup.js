import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// What jsdom leaves out.
window.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
Element.prototype.scrollIntoView ??= () => {}
HTMLDialogElement.prototype.showModal ??= function () { this.open = true }
HTMLDialogElement.prototype.close ??= function () { this.open = false; this.dispatchEvent(new Event('close')) }

afterEach(() => {
  cleanup()
  localStorage.clear()
  sessionStorage.clear()
})
