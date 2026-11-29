import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

/**
 * Aktuelle Supabase-Session.
 * session: undefined = wird noch geladen, null = ausgeloggt, Objekt = eingeloggt
 * recovery: true, wenn der Nutzer über den „Passwort vergessen“-Link kam
 */
export function useSession() {
  const [session, setSession] = useState(undefined)
  const [recovery, setRecovery] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session ?? null))
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s ?? null)
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)
      if (event === 'SIGNED_OUT') setRecovery(false)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  return { session, recovery, endRecovery: () => setRecovery(false) }
}
