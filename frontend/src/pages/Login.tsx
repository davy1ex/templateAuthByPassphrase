import { LoginForm } from '../features/auth/ui/LoginForm'

type LoginPageProps = {
  onLogin: (email: string, password: string) => Promise<boolean>
  loading: boolean
  error: string | null
}

export const LoginPage = ({ onLogin, loading, error }: LoginPageProps) => (
  <section className="layout">
    <div className="card-header">
      <h1>Account</h1>
      <p>Sign in with the admin email and password.</p>
    </div>
    <LoginForm onSubmit={onLogin} loading={loading} error={error} />
  </section>
)
