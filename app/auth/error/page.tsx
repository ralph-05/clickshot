import Link from 'next/link'

export const metadata = {
  title: 'Email confirmation | Clickshot',
  description: 'Complete your Clickshot email confirmation.',
}

export default async function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>
}) {
  const { reason } = await searchParams
  const supabaseUnavailable = reason === 'supabase-unavailable'

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-error-title">
        <Link href="/" className="auth-brand" aria-label="Return to Clickshot home">
          <span className="brand-word">clickshot</span>
        </Link>
        <p className="eyebrow">{supabaseUnavailable ? 'SIGN-IN SERVICE' : 'EMAIL CONFIRMATION'}</p>
        <h1 id="auth-error-title">{supabaseUnavailable ? 'Supabase is unreachable.' : 'That link could not be verified.'}</h1>
        <p className="auth-description">
          {supabaseUnavailable
            ? 'Check NEXT_PUBLIC_SUPABASE_URL in .env.local against the active project URL in Supabase Settings > API, then restart the dev server.'
            : 'It may have expired or already been used. Try signing in, or request a fresh confirmation link by signing up again.'}
        </p>
        <Link className="primary-button auth-submit auth-link-button" href="/auth/login">Back to sign in</Link>
      </section>
    </main>
  )
}
