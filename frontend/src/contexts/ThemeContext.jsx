import { createContext, useContext, useEffect, useState } from 'react'

const ThemeContext = createContext(null)
const STORAGE_KEY = 'polaris-theme'
const DEVICE = window.matchMedia('(prefers-color-scheme: dark)')

// `choice` is 'light', 'dark' or 'system'; `theme` is what that comes to now.
export function ThemeProvider({ children }) {
  const [choice, setChoice] = useState(() => localStorage.getItem(STORAGE_KEY) || 'system')
  const [deviceIsDark, setDeviceIsDark] = useState(DEVICE.matches)
  const theme = choice === 'system' ? (deviceIsDark ? 'dark' : 'light') : choice

  useEffect(() => {
    const follow = (event) => setDeviceIsDark(event.matches)
    DEVICE.addEventListener('change', follow)
    return () => DEVICE.removeEventListener('change', follow)
  }, [])

  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])

  function chooseTheme(next) {
    localStorage.setItem(STORAGE_KEY, next)
    setChoice(next)
  }

  const toggleTheme = () => chooseTheme(theme === 'light' ? 'dark' : 'light')

  return <ThemeContext.Provider value={{ theme, choice, chooseTheme, toggleTheme }}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within a ThemeProvider')
  return ctx
}
