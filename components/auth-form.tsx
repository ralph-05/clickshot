'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState, type FormEvent } from 'react'
import type { AuthError } from '@supabase/supabase-js'
import { Eye, EyeOff } from 'lucide-react'
import { createClient } from '../lib/supabase/client'
import { isAuthRetryableFetchError } from '../lib/supabase/errors'

type AuthMode = 'sign-in' | 'sign-up'

function getAuthErrorMessage(error: AuthError, mode: AuthMode) {
  if (error.name === 'AuthRetryableFetchError') {
    return 'Cannot reach Supabase. Verify NEXT_PUBLIC_SUPABASE_URL in .env.local matches your active project URL, then restart the dev server.'
  }

  if (error.code === 'email_address_invalid') {
    return 'Enter a valid email address and try again.'
  }

  if (error.code === 'weak_password') {
    return 'Choose a stronger password with at least 8 characters.'
  }

  if (error.code === 'over_email_send_rate_limit') {
    return 'Supabase has temporarily limited confirmation emails. Wait before trying again.'
  }

  if (error.code === 'over_request_rate_limit' || error.status === 429) {
    return 'Supabase is temporarily limiting sign-in requests. Wait before trying again.'
  }

  if (error.code === 'redirect_url_not_allowed') {
    return 'This address is not allowed for email confirmation. Add this app address under Supabase Authentication URL Configuration > Redirect URLs.'
  }

  if (error.code === 'signup_disabled') {
    return 'New accounts are disabled in Supabase Authentication settings.'
  }

  if (error.code === 'email_provider_disabled') {
    return 'Email sign-in is disabled in Supabase Authentication settings.'
  }

  if (mode === 'sign-in' && error.code === 'email_not_confirmed') {
    return 'Confirm your email using the link in your inbox, then sign in.'
  }

  if (mode === 'sign-in' && (error.code === 'invalid_credentials' || error.code === 'user_not_found')) {
    return 'That email and password combination could not be signed in.'
  }

  if (mode === 'sign-up' && (error.code === 'user_already_exists' || error.code === 'email_exists')) {
    return 'An account may already exist for this email. Try signing in instead.'
  }

  return mode === 'sign-in'
    ? 'We could not sign you in right now. Please try again.'
    : 'We could not start sign-up right now. Please try again.'
}

function getSafeNextPath(value: string | null) {
  return value?.startsWith('/') && !value.startsWith('//') && !value.includes('\\')
    ? value
    : '/'
}

export function AuthForm({ mode }: { mode: AuthMode }) {
  const router = useRouter()
  const [nextPath, setNextPath] = useState('/')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [feedback, setFeedback] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [canResendConfirmation, setCanResendConfirmation] = useState(false)
  const [isResendingConfirmation, setIsResendingConfirmation] = useState(false)
  const [showAccountCreated, setShowAccountCreated] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const isSignUp = mode === 'sign-up'

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setNextPath(getSafeNextPath(new URLSearchParams(window.location.search).get('next')))
    }
  }, [])

  function getEmailRedirectTo() {
    const redirectUrl = new URL(
      process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ??
        `${window.location.origin}/auth/callback`,
    )
    redirectUrl.searchParams.set('next', nextPath)
    return redirectUrl.toString()
  }

  async function resendConfirmation() {
    setIsResendingConfirmation(true)

    try {
      const supabase = createClient()
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim().toLowerCase(),
        options: {
          emailRedirectTo: getEmailRedirectTo(),
        },
      })

      setFeedback(
        error
          ? getAuthErrorMessage(error, 'sign-in')
          : 'If this email is eligible, a new confirmation link has been sent. Check your inbox.',
      )
      setCanResendConfirmation(false)
    } catch (error) {
      if (isAuthRetryableFetchError(error)) {
        setFeedback('Cannot reach Supabase. Verify NEXT_PUBLIC_SUPABASE_URL in .env.local matches your active project URL, then restart the dev server.')
      } else {
        console.error('Could not resend the Supabase confirmation email.', error)
        setFeedback('We could not resend the confirmation link. Please try again.')
      }
    } finally {
      setIsResendingConfirmation(false)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFeedback('')
    setCanResendConfirmation(false)
    setIsSubmitting(true)

    try {
      const supabase = createClient()
      const normalizedEmail = email.trim().toLowerCase()

      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            emailRedirectTo: getEmailRedirectTo(),
          },
        })

        if (error) {
          setFeedback(getAuthErrorMessage(error, mode))
          return
        }

        if (data.session) {
          const { error: signOutError } = await supabase.auth.signOut()
          if (signOutError) {
            console.error('Account was created, but the new session could not be signed out.', signOutError)
            setFeedback('Your account was created, but we could not end the signup session. Please try signing out, then sign in.')
            return
          }

          setShowAccountCreated(true)
          return
        }

        if (data.user?.identities?.length === 0) {
          setFeedback(
            'An account may already exist for this email. Try signing in instead, or use another email address.',
          )
          return
        }

        setFeedback(`Account created. Check ${normalizedEmail} for a confirmation link, then return here to sign in.`)
        setCanResendConfirmation(true)
        return
      }

      const { error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      })

      if (error) {
        setFeedback(getAuthErrorMessage(error, mode))
        setCanResendConfirmation(mode === 'sign-in' && error.code === 'email_not_confirmed')
        return
      }

      router.replace(nextPath)
      router.refresh()
    } catch (error) {
      if (isAuthRetryableFetchError(error)) {
        setFeedback('Cannot reach Supabase. Verify NEXT_PUBLIC_SUPABASE_URL in .env.local matches your active project URL, then restart the dev server.')
      } else {
        console.error('Could not complete the Supabase authentication request.', error)
        setFeedback('We could not complete that request. Please try again.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="auth-card" aria-labelledby="auth-title">
      {showAccountCreated && (
        <div className="modal-backdrop">
          <section
            className="share-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="account-created-title"
            aria-describedby="account-created-description"
          >
            <h2 id="account-created-title">Account created</h2>
            <p id="account-created-description">Your account is ready. Sign in to continue to Clickshot.</p>
            <button
              className="primary-button"
              type="button"
              autoFocus
              onClick={() => {
                setShowAccountCreated(false)
                router.replace(`/auth/login${nextPath === '/' ? '' : `?next=${encodeURIComponent(nextPath)}`}`)
              }}
            >
              Go to sign in
            </button>
          </section>
        </div>
      )}
      <Link href="/" className="auth-brand" aria-label="Return to Clickshot home">
        <span className="brand-word">clickshot</span>
      </Link>
      <p className="eyebrow">YOUR PERSONAL PHOTO BOOTH</p>
      <h1 id="auth-title">{isSignUp ? 'Make room for memories.' : 'Welcome back.'}</h1>
      <p className="auth-description">
        {isSignUp
          ? 'Create an account to get started with Clickshot.'
          : 'Sign in to your Clickshot account.'}
      </p>

      <form className="auth-form" onSubmit={handleSubmit}>
        <label htmlFor="auth-email">Email address</label>
        <input
          id="auth-email"
          name="email"
          type="email"
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect="off"
          inputMode="email"
          enterKeyHint="next"
          spellCheck={false}
          required
          maxLength={254}
          value={email}
          onChange={event => setEmail(event.target.value)}
        />

        <label htmlFor="auth-password">Password</label>
        <div className="auth-password-field">
          <input
            id="auth-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
            enterKeyHint="go"
            aria-describedby={isSignUp ? 'auth-password-hint' : undefined}
            required
            minLength={isSignUp ? 8 : undefined}
            maxLength={72}
            value={password}
            onChange={event => setPassword(event.target.value)}
          />
          <button
            className="auth-password-toggle"
            type="button"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
            onClick={() => setShowPassword(visible => !visible)}
          >
            {showPassword ? <EyeOff size={18}/> : <Eye size={18}/>}
            <span>{showPassword ? 'Hide' : 'Show'}</span>
          </button>
        </div>
        {isSignUp && <p className="auth-hint" id="auth-password-hint">Use at least 8 characters.</p>}

        {feedback && (
          <div className="auth-feedback">
            <p role="status" aria-live="polite">{feedback}</p>
            {canResendConfirmation && (
              <button
                className="auth-resend"
                type="button"
                onClick={resendConfirmation}
                disabled={isResendingConfirmation}
              >
                {isResendingConfirmation ? 'Sending link…' : 'Resend confirmation email'}
              </button>
            )}
          </div>
        )}

        <button className="primary-button auth-submit" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Please wait…' : isSignUp ? 'Create account' : 'Sign in'}
        </button>
      </form>

      <p className="auth-switch">
        {isSignUp ? 'Already have an account?' : 'New to Clickshot?'}{' '}
        <Link href={`${isSignUp ? '/auth/login' : '/auth/sign-up'}${nextPath === '/' ? '' : `?next=${encodeURIComponent(nextPath)}`}`}>
          {isSignUp ? 'Sign in' : 'Create an account'}
        </Link>
      </p>
    </section>
  )
}
