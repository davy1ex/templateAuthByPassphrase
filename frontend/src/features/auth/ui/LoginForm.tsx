import { useId, useState, type FormEvent } from 'react'

type LoginFormProps = {
  onSubmit: (email: string, password: string) => Promise<boolean>
  loading: boolean
  error: string | null
}

export const LoginForm = ({ onSubmit, loading, error }: LoginFormProps) => {
  const emailId = useId()
  const passwordId = useId()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const success = await onSubmit(email, password)
    if (success) {
      setEmail('')
      setPassword('')
    }
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <label htmlFor={emailId} className="label">
        Email
      </label>
      <input
        id={emailId}
        className="input"
        type="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder="you@example.com"
        autoComplete="email"
        required
        disabled={loading}
      />
      <label htmlFor={passwordId} className="label">
        Password
      </label>
      <input
        id={passwordId}
        className="input"
        type="password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        placeholder="Enter your password"
        autoComplete="current-password"
        required
        disabled={loading}
      />
      {error ? <div className="error">{error}</div> : null}
      <button className="button" type="submit" disabled={loading}>
        {loading ? 'Checking...' : 'Sign in'}
      </button>
    </form>
  )
}
