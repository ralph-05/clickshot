import { AuthForm } from '../../../components/auth-form'

export const metadata = {
  title: 'Sign in | Clickshot',
  description: 'Sign in to your Clickshot account.',
}

export default function SignInPage() {
  return (
    <main className="auth-page">
      <AuthForm mode="sign-in" />
    </main>
  )
}
