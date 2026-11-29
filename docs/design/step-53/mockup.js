// Mockup behaviour only. Add ?theme=dark or ?menu=open to the address.
const params = new URLSearchParams(location.search)
const root = document.documentElement
root.dataset.theme = params.get('theme') ||
  (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')

document.addEventListener('DOMContentLoaded', () => {
  const opener = document.querySelector('[data-menu]')
  const setMenu = (open) => {
    root.classList.toggle('menu-open', open)
    opener.setAttribute('aria-expanded', open)
  }
  setMenu(params.get('menu') === 'open')
  // On narrow screens the tab row scrolls: keep the current tab in sight.
  const tab = document.querySelector('.tabs .on')
  if (tab) tab.parentElement.scrollLeft = tab.offsetLeft - tab.parentElement.offsetLeft - 16
  opener.addEventListener('click', () => setMenu(true))
  document.querySelectorAll('[data-menu-close]').forEach((el) => el.addEventListener('click', () => setMenu(false)))
  document.addEventListener('keydown', (e) => e.key === 'Escape' && setMenu(false))
  document.querySelectorAll('[data-theme-toggle]').forEach((el) =>
    el.addEventListener('click', () => {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
    }))
})
