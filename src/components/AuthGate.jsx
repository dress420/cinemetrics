import Login from '../pages/Login'

/** Zeigt den Inhalt nur mit Login — sonst ein Anmeldefeld direkt auf der Seite. */
export default function AuthGate({ session, title, children }) {
  if (session === undefined) return null // Session lädt noch (kurz beim Start)
  if (session) return children
  return (
    <div className="auth-gate">
      <Login embedded heading={`Sign in to use ${title}`} />
    </div>
  )
}
