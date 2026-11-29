import { useEffect, useState } from 'react'

// Verfügbare Designs — „mono“ ist der Standard. Technisch ist „ice“ das Basis-CSS (ohne data-theme-Attribut).
export const THEMES = [
  { id: 'mono', label: 'Mono', sub: 'OLED black · white',  bg: '#000000', accent: '#ffffff' },
  { id: 'ice',  label: 'Ice',  sub: 'Dark · ice blue',     bg: '#080a0d', accent: '#4d9fd6' },
]
const DEFAULT = 'mono'

const KEY = 'cinemetrics-theme'
const EVENT = 'cinemetrics-theme'
const byId = (id) => THEMES.find(t => t.id === id) || THEMES.find(t => t.id === DEFAULT)

export const getTheme = () => { try { return byId(localStorage.getItem(KEY)).id } catch { return DEFAULT } }

export function applyTheme(id) {
  const t = byId(id)
  const root = document.documentElement
  if (t.id === 'ice') root.removeAttribute('data-theme')
  else root.setAttribute('data-theme', t.id)
  // Statusleiste am Handy (PWA) passend einfärben
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.bg)
}

export function setTheme(id) {
  try { localStorage.setItem(KEY, byId(id).id) } catch {}
  applyTheme(id)
  window.dispatchEvent(new Event(EVENT))
}

/** Aktuelles Theme + Setter; bleibt zwischen mehreren Umschaltern synchron. */
export function useTheme() {
  const [theme, setState] = useState(getTheme)
  useEffect(() => {
    const sync = () => setState(getTheme())
    window.addEventListener(EVENT, sync)
    return () => window.removeEventListener(EVENT, sync)
  }, [])
  return [theme, setTheme]
}
