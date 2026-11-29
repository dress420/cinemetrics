import { useState, useEffect } from 'react'
import { NavLink } from 'react-router-dom'
import { Search, Plus, Smartphone, LogOut, LogIn } from 'lucide-react'
import { NAV_GROUPS } from '../lib/nav'
import { LogoMark } from './Logo'
import './Sidebar.css'

// Schmale Icon-Leiste (Ember-Layout). Labels erscheinen als Tooltip beim Hovern.
export default function Sidebar({ filmCount, onSearch, onAdd, onToggleMode, userEmail, onSignOut, onSignIn }) {
  const [tip, setTip] = useState(null)
  const [menu, setMenu] = useState(null) // Position des Account-Menüs (fixed, damit die Leiste es nicht abschneidet)

  // Account-Menü bei Klick daneben oder Escape schließen
  useEffect(() => {
    if (!menu) return
    const close = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !e.target.closest('.rail-menu, .rail-avatar')) setMenu(null) }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close) }
  }, [menu])

  const toggleMenu = (e) => {
    if (menu) { setMenu(null); return }
    const r = e.currentTarget.getBoundingClientRect()
    setTip(null)
    setMenu({ left: r.right + 12, bottom: window.innerHeight - r.bottom })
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
        <button className="rail-item" onClick={onToggleMode} {...tipProps('Mobile view')}>
          <Smartphone size={18} strokeWidth={1.75} />
        </button>
        {!userEmail ? (
          <button className="rail-item rail-signin" onClick={onSignIn} {...tipProps('Sign in')}>
            <LogIn size={18} strokeWidth={1.75} />
          </button>
        ) : (
        <button className="rail-avatar" onClick={toggleMenu} aria-expanded={!!menu} {...(menu ? { 'aria-label': 'Account' } : tipProps(userEmail || 'Account'))}>
          {userEmail.charAt(0).toUpperCase()}
        </button>
        )}
      </div>

      {menu && (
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
