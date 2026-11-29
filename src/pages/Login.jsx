import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import Logo from '../components/Logo'
import './Login.css'

const COPY = {
  signin: { title: 'Welcome back',        sub: 'Sign in to your library.',                 button: 'Sign in' },
  signup: { title: 'Create your account', sub: 'Your library, ratings and stats — private to you.', button: 'Create account' },
  forgot: { title: 'Reset password',      sub: "We'll email you a link to set a new one.", button: 'Send reset link' },
  reset:  { title: 'Set a new password',  sub: 'Choose a new password for your account.',  button: 'Save password' },
}

// Supabase-Fehler in verständliche Sätze übersetzen
function friendly(err) {
  const m = String(err?.message || err || '')
  if (/invalid login credentials/i.test(m)) return 'Wrong email or password.'
  if (/email not confirmed/i.test(m)) return 'Please confirm your email first — check your inbox.'
  if (/already registered|already been registered/i.test(m)) return 'That email already has an account — sign in instead.'
  if (/signups? not allowed|signup.*disabled/i.test(m)) return 'New sign-ups are turned off for this site.'
  if (/rate limit|too many/i.test(m)) return 'Too many attempts — wait a few minutes and try again.'
  if (/at least \d+ characters/i.test(m)) return m
  if (/failed to fetch|network/i.test(m)) return "Can't reach the server — check your connection."
  return m || 'Something went wrong. Try again.'
}

// embedded: als Karte in einer Seite oder einem Fenster statt als ganze Seite
// heading: eigene Überschrift fürs Einloggen (z. B. „Sign in to use My Library“)
export default function Login({ recovery = false, onRecovered, embedded = false, heading, onClose }) {
  const [mode, setMode] = useState(recovery ? 'reset' : 'signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => { if (recovery) setMode('reset') }, [recovery])

  const switchMode = (m) => { setMode(m); setError(''); setNotice('') }

  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    setBusy(true); setError(''); setNotice('')
    const redirectTo = window.location.origin
    try {
      if (mode === 'signin') {
        const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (err) throw err
      } else if (mode === 'signup') {
        const { data, error: err } = await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: redirectTo } })
        if (err) throw err
        if (!data.session) {
          setMode('signin')
          setNotice('Almost done — confirm your email via the link we just sent, then sign in.')
        }
      } else if (mode === 'forgot') {
        const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo })
        if (err) throw err
        setNotice('If that email has an account, a reset link is on its way.')
      } else if (mode === 'reset') {
        const { error: err } = await supabase.auth.updateUser({ password })
        if (err) throw err
        onRecovered?.()
      }
    } catch (err) {
      setError(friendly(err))
    }
    setBusy(false)
  }

  const copy = mode === 'signin' && heading
    ? { ...COPY.signin, title: heading, sub: 'Your library, watchlist and stats are saved to your free account.' }
    : COPY[mode]
  const showEmail = mode !== 'reset'
  const showPassword = mode !== 'forgot'

  return (
    <div className={`login${embedded ? ' login-embedded' : ''}`}>
      {!embedded && <div className="login-glow" aria-hidden="true" />}
      <form className="login-card" onSubmit={submit}>
        {onClose && <button type="button" className="login-close" onClick={onClose} aria-label="Close"><X size={16} /></button>}
        <div className="login-logo"><Logo size={30} /></div>
        <h1 className="login-title">{copy.title}</h1>
        <p className="login-sub">{copy.sub}</p>

        {notice && <div className="login-notice" role="status">{notice}</div>}

        {showEmail && (
          <label className="login-field">
            <span>EMAIL</span>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" required autoFocus={!embedded || !!onClose} placeholder="you@example.com" />
          </label>
        )}
        {showPassword && (
          <label className="login-field">
            <span>{mode === 'reset' ? 'NEW PASSWORD' : 'PASSWORD'}</span>
            <input
              type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={6}
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              autoFocus={mode === 'reset'}
              placeholder={mode === 'signin' ? '••••••••' : 'At least 6 characters'}
            />
          </label>
        )}

        {error && <div className="login-error" role="alert">{error}</div>}

        <button className="btn-primary login-submit" type="submit" disabled={busy}>
          {busy ? 'One moment…' : copy.button}
        </button>

        <div className="login-links">
          {mode === 'signin' && <>
            <button type="button" onClick={() => switchMode('forgot')}>Forgot password?</button>
            <button type="button" onClick={() => switchMode('signup')}>Create account</button>
          </>}
          {(mode === 'signup' || mode === 'forgot') && (
            <button type="button" onClick={() => switchMode('signin')}>← Back to sign in</button>
          )}
        </div>
      </form>
    </div>
  )
}
