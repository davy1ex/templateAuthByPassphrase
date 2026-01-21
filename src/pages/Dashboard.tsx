type DashboardProps = {
  onLogout: () => Promise<void>
  loading: boolean
}

export const Dashboard = ({ onLogout, loading }: DashboardProps) => (
  <section className="layout">
    <div className="card">
      <h1>Добро пожаловать</h1>
      <p>Вы авторизованы. Здесь может быть содержимое личного кабинета.</p>
      <div className="actions">
        <button className="button button-secondary" onClick={onLogout} disabled={loading}>
          {loading ? 'Выходим...' : 'Выйти'}
        </button>
      </div>
    </div>
  </section>
)
