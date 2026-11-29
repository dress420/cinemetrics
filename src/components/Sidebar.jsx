import { useState, useEffect } from 'react'
import { NavLink } from 'react-router-dom'
import { Search, Plus, Smartphone, LogOut, LogIn, Palette } from 'lucide-react'
import { NAV_GROUPS } from '../lib/nav'
import { LogoMark } from './Logo'
import ThemePicker from './ThemePicker'
import './Sidebar.css'

// Schmale Icon-Leiste (Ember-Layout). Labels erscheinen als Tooltip beim Hovern.
export default function Sidebar({ filmCount, onSearch, onAdd, onToggleMode, userEmail, onSignOut, onSignIn }) {
  const [tip, setTip] = useState(null)
  const [menu, setMenu] = useState(null) // { type: 'account' | 'theme', left, bottom } — fixed, damit die Leiste es nicht abschneidet

  // Menü bei Klick daneben oder Escape schließen
  useEffect(() => {
    if (!menu) return
    const close = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !e.target.closest('.rail-menu, [data-rail-menu]')) setMenu(null) }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close) }
  }, [menu])

  const toggleMenu = (type) => (e) => {
    if (menu?.type === type) { setMenu(null); return }
    const r = e.currentTarget.getBoundingClientRect()
    setTip(null)
    setMenu({ type, left: r.right + 12, bottom: window.innerHeight - r.bottom })
  }

  const showTip = (label) => (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    setTip({ label, top: r.top + r.height / 2 })
  }
  const hideTip = () => setTip(null)
  const tipProps = (label) => ({
    onMouseEnter: showTip(label),
    onMouseLeave: hideTip,
    onFocus: showTip(label),
    onBlur: hideTip,
    'aria-label': label,
  })

  return (
    <aside className="rail">
      <NavLink to="/" className="rail-logo" {...tipProps('CineMetrics')}>
        <LogoMark size={36} />
      </NavLink>

      <div className="rail-actions">
        <button className="rail-item" onClick={onSearch} {...tipProps('Search  ⌘K')}>
          <Search size={19} strokeWidth={1.75} />
        </button>
        <button className="rail-item rail-item-add" onClick={onAdd} {...tipProps('Add film')}>
          <Plus size={19} strokeWidth={2} />
        </button>
      </div>

      <nav className="rail-nav" onScroll={hideTip}>
        {NAV_GROUPS.map((group, gi) => (
          <div key={group.section} className="rail-group">
            {gi > 0 && <div className="rail-sep" />}
            {group.items.map(({ to, label, icon: Icon, badge }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) => `rail-item${isActive ? ' active' : ''}`}
                {...tipProps(badge && filmCount ? `${label} · ${filmCount}` : label)}
              >
                <Icon size={19} strokeWidth={1.75} />
                {badge && filmCount > 0 && <span className="rail-dot" />}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <div className="rail-footer">
        <button className={`rail-item${menu?.type === 'theme' ? ' active' : ''}`} data-rail-menu onClick={toggleMenu('theme')} aria-expanded={menu?.type === 'theme'} {...(menu ? { 'aria-label': 'Appearance' } : tipProps('Appearance'))}>
          <Palette size={18} strokeWidth={1.75} />
        </button>
        <button className="rail-item" onClick={onToggleMode} {...tipProps('Mobile view')}>
          <Smartphone size={18} strokeWidth={1.75} />
        </button>
        {!userEmail ? (
          <button className="rail-item rail-signin" onClick={onSignIn} {...tipProps('Sign in')}>
            <LogIn size={18} strokeWidth={1.75} />
          </button>
        ) : (
        <button className="rail-avatar" data-rail-menu onClick={toggleMenu('account')} aria-expanded={menu?.type === 'account'} {...(menu ? { 'aria-label': 'Account' } : tipProps(userEmail || 'Account'))}>
          {userEmail.charAt(0).toUpperCase()}
        </button>
        )}
      </div>

      {menu?.type === 'theme' && (
        <div className="rail-menu rail-menu-theme" style={{ left: menu.left, bottom: menu.bottom }}>
          <div className="rail-menu-label">Appearance</div>
          <div className="rail-menu-body"><ThemePicker /></div>
        </div>
      )}

      {menu?.type === 'account' && (
        <div className="rail-menu" style={{ left: menu.left, bottom: menu.bottom }} role="menu">
          <div className="rail-menu-label">Signed in as</div>
          <div className="rail-menu-email">{userEmail}</div>
          <button className="rail-menu-item" role="menuitem" onClick={() => { setMenu(null); onSignOut?.() }}>
            <LogOut size={15} strokeWidth={1.9} /> Sign out
          </button>
        </div>
      )}

      {tip && (
        <div className="rail-tip" style={{ top: tip.top }} role="tooltip">
          {tip.label}
        </div>
      )}
    </aside>
  )
}
