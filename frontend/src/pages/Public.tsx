import { Link } from 'react-router-dom'

type PublicPageProps = {
  authenticated: boolean
}

export const PublicPage = ({ authenticated }: PublicPageProps) => (
  <section className="layout">
    <div className="card">
      <div className="card-header">
        <h1>Welcome</h1>
        <p>
          Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer posuere erat a ante
          venenatis dapibus posuere velit aliquet.
        </p>
      </div>
      {!authenticated ? (
        <div className="actions">
          <Link className="button" to="/signin">
            Sign in
          </Link>
        </div>
      ) : null}
    </div>
  </section>
)
