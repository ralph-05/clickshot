import { createClient } from '../../../lib/supabase/server'
import { NextResponse, type NextRequest } from 'next/server'
import { isAuthRetryableFetchError } from '../../../lib/supabase/errors'

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code')
  const tokenHash = request.nextUrl.searchParams.get('token_hash')
  const verificationType = request.nextUrl.searchParams.get('type')
  const requestedPath = request.nextUrl.searchParams.get('next')
  const nextPath = requestedPath?.startsWith('/') &&
    !requestedPath.startsWith('//') &&
    !requestedPath.includes('\\')
    ? requestedPath
    : '/'

  if (tokenHash) {
    if (verificationType !== 'email') {
      return NextResponse.redirect(new URL('/auth/error', request.url))
    }

    try {
      const supabase = await createClient()
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type: 'email',
      })

      if (!error) {
        return NextResponse.redirect(new URL(nextPath, request.url))
      }

      if (isAuthRetryableFetchError(error)) {
        return NextResponse.redirect(new URL('/auth/error?reason=supabase-unavailable', request.url))
      }

      console.error('Could not verify the Supabase email confirmation token.', error)
    } catch (error) {
      if (!isAuthRetryableFetchError(error)) throw error
      return NextResponse.redirect(new URL('/auth/error?reason=supabase-unavailable', request.url))
    }

    return NextResponse.redirect(new URL('/auth/error', request.url))
  }

  if (code) {
    try {
      const supabase = await createClient()
      const { error } = await supabase.auth.exchangeCodeForSession(code)

      if (!error) {
        return NextResponse.redirect(new URL(nextPath, request.url))
      }

      if (isAuthRetryableFetchError(error)) {
        return NextResponse.redirect(new URL('/auth/error?reason=supabase-unavailable', request.url))
      }
    } catch (error) {
      if (!isAuthRetryableFetchError(error)) throw error
      return NextResponse.redirect(new URL('/auth/error?reason=supabase-unavailable', request.url))
    }
  }

  return NextResponse.redirect(new URL('/auth/error', request.url))
}
