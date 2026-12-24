import { ClickshotApp } from '../clickshot-app'
import { redirect } from 'next/navigation'
import { createClient } from '../../lib/supabase/server'
import { isAuthRetryableFetchError } from '../../lib/supabase/errors'

export default async function NestedPage({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params
  const protectedViews = ['studio', 'gallery', 'preview']

  if (protectedViews.includes(slug[0])) {
    const supabase = await createClient()
    let isSignedIn = false
    try {
      const { data, error } = await supabase.auth.getUser()
      if (error && error.name !== 'AuthSessionMissingError') {
        throw error
      }
      isSignedIn = Boolean(data.user && !data.user.is_anonymous)
    } catch (error) {
      if (!isAuthRetryableFetchError(error)) throw error
      redirect('/auth/error?reason=supabase-unavailable')
    }

    if (!isSignedIn) redirect(`/auth/login?next=${encodeURIComponent(`/${slug[0]}`)}`)
  }

  return <ClickshotApp />
}
