import { createClient } from '../../../lib/supabase/server'
import { NextResponse, type NextRequest } from 'next/server'
import { isAuthRetryableFetchError } from '../../../lib/supabase/errors'

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code')
  const requestedPath = request.nextUrl.searchParams.get('next')
  const nextPath = requestedPath?.startsWith('/') &&
    !requestedPath.startsWith('//') &&
    !requestedPath.includes('\\')
    ? requestedPath
    : '/'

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
