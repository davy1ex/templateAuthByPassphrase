import { useId, useState, type FormEvent } from 'react'

type LoginFormProps = {
  onSubmit: (password: string) => Promise<boolean>
  loading: boolean
  error: string | null
}

export const LoginForm = ({ onSubmit, loading, error }: LoginFormProps) => {
  const inputId = useId()
  const [password, setPassword] = useState('')

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const success = await onSubmit(password)
    if (success) {
      setPassword('')
    }
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <label htmlFor={inputId} className="label">
        Код доступа
      </label>
      <input
        id={inputId}
        className="input"
        type="password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        placeholder="Введите пароль"
        autoComplete="current-password"
        required
        disabled={loading}
      />
      {error ? <div className="error">{error}</div> : null}
      <button className="button" type="submit" disabled={loading}>
        {loading ? 'Проверяем...' : 'Войти'}
      </button>
    </form>
  )
}
