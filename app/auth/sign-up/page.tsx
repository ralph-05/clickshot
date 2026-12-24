import { AuthForm } from '../../../components/auth-form'

export const metadata = {
  title: 'Create an account | Clickshot',
  description: 'Create your Clickshot account.',
}

export default function SignUpPage() {
  return (
    <main className="auth-page">
      <AuthForm mode="sign-up" />
    </main>
  )
}
