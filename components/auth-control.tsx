'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { createClient } from '../lib/supabase/client'

export function AuthControl() {
  const [email, setEmail] = useState<string | null>(null)
  const [signOutError, setSignOutError] = useState(false)

  useEffect(() => {
    const supabase = createClient()
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setEmail(session?.user.email ?? null)
      setSignOutError(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  async function signOut() {
    const { error } = await createClient().auth.signOut()
    setSignOutError(Boolean(error))
  }

  if (!email) {
    return <Link className="sign-in" href="/auth/login">Sign In</Link>
  }

  return (
    <div className="auth-control">
      <span className="auth-email" title={email}>{email}</span>
      <button className="sign-in" type="button" onClick={signOut}>Sign out</button>
      {signOutError && <span className="sr-only" role="status">Could not sign out. Please try again.</span>}
    </div>
  )
}
