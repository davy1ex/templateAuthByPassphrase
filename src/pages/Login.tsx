import { LoginForm } from '../features/auth/ui/LoginForm'

type LoginPageProps = {
  onLogin: (password: string) => Promise<boolean>
  loading: boolean
  error: string | null
}

export const LoginPage = ({ onLogin, loading, error }: LoginPageProps) => (
  <section className="layout">
    <div className="card-header">
      <h1>Личный кабинет</h1>
      <p>Доступ по коду, известному заранее.</p>
    </div>
    <LoginForm onSubmit={onLogin} loading={loading} error={error} />
  </section>
)
