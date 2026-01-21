import { Link } from 'react-router-dom'

export const PublicPage = () => (
  <section className="layout">
    <div className="card">
      <div className="card-header">
        <h1>Добро пожаловать</h1>
        <p>
          Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer posuere erat a ante
          venenatis dapibus posuere velit aliquet.
        </p>
      </div>
      <div className="actions">
        <Link className="button" to="/login">
          Войти
        </Link>
      </div>
    </div>
  </section>
)
