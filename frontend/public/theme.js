// Runs before the page is drawn, so that dark mode doesn't start with a white
// flash. contexts/ThemeContext.jsx takes over once the app has loaded.
(function () {
  let choice = null
  try { choice = localStorage.getItem('polaris-theme') } catch { /* storage is blocked */ }
  if (choice !== 'light' && choice !== 'dark') choice = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  document.documentElement.dataset.theme = choice
})()
