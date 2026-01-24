import { Link } from 'react-router-dom'

type DashboardProps = {
  onLogout: () => Promise<void>
  loading: boolean
  isAdmin: boolean
}

export const Dashboard = ({ onLogout, loading, isAdmin }: DashboardProps) => (
  <section className="layout">
    <div className="card">
      <h1>Welcome</h1>
      <p>You are signed in. Your dashboard content can live here.</p>
      <div className="actions">
        {isAdmin ? (
          <Link className="button" to="/admin">
            Manage users
          </Link>
        ) : null}
        <button className="button button-secondary" onClick={onLogout} disabled={loading}>
          {loading ? 'Signing out...' : 'Sign out'}
        </button>
      </div>
    </div>
  </section>
)
