import type { ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import './App.css'
import { useAuth } from './features/auth/model/useAuth'
import { Dashboard } from './pages/Dashboard'
import { LoginPage } from './pages/Login'
import { PublicPage } from './pages/Public'

type RequireAuthProps = {
  authenticated: boolean
  children: ReactNode
}

const RequireAuth = ({ authenticated, children }: RequireAuthProps) =>
  authenticated ? children : <Navigate to="/login" replace />

function App() {
  const { authenticated, checking, processing, error, login, logout } = useAuth()

  if (checking) {
    return (
      <div className="layout">
        <div className="card">
          <h1>Проверяем доступ...</h1>
        </div>
      </div>
    )
  }

  return (
    <main className="app">
      <Routes>
        <Route path="/" element={<PublicPage />} />
        <Route
          path="/login"
          element={
            authenticated ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <LoginPage onLogin={login} loading={processing} error={error} />
            )
          }
        />
        <Route
          path="/dashboard"
          element={
            <RequireAuth authenticated={authenticated}>
              <Dashboard onLogout={logout} loading={processing} />
            </RequireAuth>
          }
        />
        <Route path="*" element={<Navigate to={authenticated ? '/dashboard' : '/'} replace />} />
      </Routes>
    </main>
  )
}

export default App
