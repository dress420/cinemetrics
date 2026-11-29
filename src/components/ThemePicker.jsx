import { Check } from 'lucide-react'
import { THEMES, useTheme } from '../lib/theme'
import './ThemePicker.css'

/** Auswahl zwischen den Designs (wird pro Gerät gespeichert, auch ohne Login). */
export default function ThemePicker() {
  const [theme, setTheme] = useTheme()
  return (
    <div className="theme-picker" role="radiogroup" aria-label="Theme">
      {THEMES.map(t => (
        <button
          key={t.id}
          role="radio"
          aria-checked={theme === t.id}
          className={`theme-opt${theme === t.id ? ' active' : ''}`}
          onClick={() => setTheme(t.id)}
        >
          <span className="theme-swatch" style={{ background: t.bg }}>
            <span style={{ background: t.accent }} />
          </span>
          <span className="theme-opt-text">
            <span className="theme-opt-label">{t.label}</span>
            <span className="theme-opt-sub">{t.sub}</span>
          </span>
          {theme === t.id && <Check size={15} strokeWidth={2.4} className="theme-opt-check" />}
        </button>
      ))}
    </div>
  )
}
