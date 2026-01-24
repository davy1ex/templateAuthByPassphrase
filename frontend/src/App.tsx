import type { ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import './App.css'
import { useAuth } from './features/auth/model/useAuth'
import { AdminPage } from './pages/Admin'
import { Dashboard } from './pages/Dashboard'
import { LoginPage } from './pages/Login'
import { PublicPage } from './pages/Public'

type RequireAuthProps = {
  authenticated: boolean
  children: ReactNode
}

const RequireAuth = ({ authenticated, children }: RequireAuthProps) =>
  authenticated ? children : <Navigate to="/signin" replace />

type RequireAdminProps = {
  authenticated: boolean
  role: 'ADMIN' | 'USER' | null
  children: ReactNode
}

const RequireAdmin = ({ authenticated, role, children }: RequireAdminProps) => {
  if (!authenticated) {
    return <Navigate to="/signin" replace />
  }
  if (role !== 'ADMIN') {
    return <Navigate to="/dashboard" replace />
  }
  return children
}

function App() {
  const {
    authenticated,
    checking,
    processing,
    error,
    login,
    logout,
    csrfToken,
    csrfHeaderName,
    role,
  } = useAuth()

  if (checking) {
    return (
      <div className="layout">
        <div className="card">
          <h1>Checking access...</h1>
        </div>
      </div>
    )
  }

  return (
    <main className="app">
      <Routes>
        <Route path="/" element={<PublicPage authenticated={authenticated} />} />
        <Route
          path="/signin"
          element={
            authenticated ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <LoginPage onLogin={login} loading={processing} error={error} />
            )
          }
        />
        <Route path="/login" element={<Navigate to="/signin" replace />} />
        <Route
          path="/dashboard"
          element={
            <RequireAuth authenticated={authenticated}>
              <Dashboard onLogout={logout} loading={processing} isAdmin={role === 'ADMIN'} />
            </RequireAuth>
          }
        />
        <Route
          path="/admin"
          element={
            <RequireAdmin authenticated={authenticated} role={role}>
              <AdminPage csrfToken={csrfToken} csrfHeaderName={csrfHeaderName} />
            </RequireAdmin>
          }
        />
        <Route path="*" element={<Navigate to={authenticated ? '/dashboard' : '/'} replace />} />
      </Routes>
    </main>
  )
}

export default App
