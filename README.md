# exampleAuth

A small example of a personal account with authentication by a known password.
The password is stored in PostgreSQL as a bcrypt hash, and the session is issued via an HttpOnly cookie.

## Table of contents

- [Where the password is stored](#where-the-password-is-stored)
- [Frontend](#frontend)
- [Temporary session storage](#temporary-session-storage)
- [Routing](#routing)
  - [Frontend](#frontend-1)
  - [Backend](#backend)
- [Data flow](#data-flow)
- [Security](#security)
- [Possible extensions (production-ready)](#possible-extensions-production-ready)
- [Requirements](#requirements)
- [Config and docs](#config-and-docs)
  - [Environment variables](#environment-variables)
  - [Deployment scenarios](#deployment-scenarios)
    - [Local (Node.js + Postgres)](#local-nodejs--postgres)
    - [Docker Compose (single container for API + client)](#docker-compose-single-container-for-api--client)
    - [CI/CD (fast demo run)](#cicd-fast-demo-run)
- [Quick start (local)](#quick-start-local)
- [Run](#run)
- [Database (Prisma)](#database-prisma)
  - [LoginAudit (login audit)](#loginaudit-login-audit)
- [Extending the User model](#extending-the-user-model)
  - [Quick view and edits via Prisma Studio](#quick-view-and-edits-via-prisma-studio)
  - [View/edit via psql](#viewedit-via-psql)
  - [Update the password the standard way](#update-the-password-the-standard-way)
- [API](#api)
- [Quick start (Docker / CI/CD)](#quick-start-docker--cicd)
- [Public release](#public-release)

## Where the password is stored

- The source password is set via the `AUTH_PASSWORD` environment variable.
- On startup, the seeder (`prisma/seed.ts`) hashes the password (bcrypt) and saves it
  in the `AuthSecret` table (see `prisma/schema.prisma`).
- Only the password hash is stored in the DB; plaintext is never stored.

## Frontend

- The UI is built with React (Vite + TypeScript).
- In Docker mode, the server serves the built React bundle from `dist/`.

## Temporary session storage

- Sessions are stored in Node.js process memory (in-memory Map).
- Implementation: `server/services/sessionStore.ts`.
- TTL is set via `SESSION_TTL_MINUTES`, default 60 minutes.
- After a container/process restart, active sessions are cleared.

## Routing

### Frontend

- React Router (`react-router-dom`) is used.
- Public screen: `PublicPage` at `/` with a short description and a "Log in" button.
- Login page: `/login` (shown when `authenticated = false`).
- Private screen: `/dashboard` with `Dashboard`, protected via `RequireAuth`.
- Auth status is fetched from `GET /api/me` at app startup.

### Backend

- `POST /api/login` — public endpoint, accepts a password, issues a session (cookie) and a CSRF token.
- `GET /api/me` — public endpoint, returns `authenticated` and a CSRF token for the current cookie.
- `POST /api/logout` — clears the session, requires the `x-csrf-token` header.
- In Docker mode, the static client is served and there is a fallback to `index.html`
  for all other routes (SPA behavior).

## Data flow

```mermaid
flowchart TD
  User[User] -->|"Open / or /login"| Client[ReactApp]
  Client -->|"GET /api/me"| Api[ExpressApi]
  Api -->|"Read session cookie"| SessionStore[SessionStore]
  SessionStore -->|"Session ok?"| Api
  Api -->|"authenticated + csrfToken"| Client
  Client -->|"POST /api/login"| Api
  Api -->|"Compare passwordHash"| Database[Postgres]
  Database --> Api
  Api -->|"Set HttpOnly cookie + csrfToken"| Client
  Client -->|"POST /api/logout (x-csrf-token)"| Api
  Api -->|"Delete session"| SessionStore
```

## Security

- Rate limiting and brute-force protection for `POST /api/login`:
  - per-IP limit: `RATE_LIMIT_IP_PER_MIN` (default 5/min).
  - per-account limit: `RATE_LIMIT_ACCOUNT_PER_MIN` (default 20/min).
- CSRF (synchronizer token) for cookie sessions:
  - token is issued on successful `POST /api/login`;
  - `GET /api/me` returns the current token for the active session;
  - state-changing requests require the `x-csrf-token` header (configured via `CSRF_HEADER_NAME`).
- Login audit:
  - all login attempts are recorded in the `LoginAudit` table (success/failure, IP, User-Agent).

## Possible extensions (production-ready)

- Users and roles: add `User`, `Role`, `UserRole` models and RBAC checks.
- Session storage: move sessions to Redis/DB to avoid losing them on restart.
- Security: WAF/IPS, suspicious IP checks, 2FA.
- Auth UX: password recovery, password change, email confirmation.
- Login providers: OAuth (Google/GitHub), SSO, magic link.
- Observability: metrics, alerts, tracing, auth event logging.

## Requirements

- Node.js 20+
- PostgreSQL

## Config and docs

### Environment variables

All used variables are in `env.example`. Copy it to `.env` and
adjust the values for your environment.

Additional security settings:

- `RATE_LIMIT_IP_PER_MIN` — login limit per IP (per minute).
- `RATE_LIMIT_ACCOUNT_PER_MIN` — login limit per account (per minute).
- `CSRF_HEADER_NAME` — header name for the CSRF token.

### Deployment scenarios

#### Local (Node.js + Postgres)

1. Copy `env.example` to `.env` and fill in `DATABASE_URL` and `AUTH_PASSWORD`.
2. Run migrations and seed:
   ```bash
   npm run db:migrate
   npm run db:seed
   ```
3. Start:
   ```bash
   npm run dev
   ```

#### Docker Compose (single container for API + client)

```bash
docker compose up --build
```

The server serves the built client and the API on one port (`http://localhost:5174`).

#### CI/CD (fast demo run)

- Uses `docker compose up --build` with `prisma db push` and `prisma db seed` on container startup.
- Suitable for demo/preview environments; for production, use migrations and external session storage.

## Quick start (local)

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create `.env` (example is in `env.example`):
   ```bash
   cp env.example .env
   ```

3. Configure `DATABASE_URL` and password in `.env`:
   ```env
   DATABASE_URL="postgresql://postgres:postgres@localhost:5432/exampleauth?schema=public"
   AUTH_PASSWORD="your-secret-password"
   ```

4. Apply migrations (including new tables like `LoginAudit`) and create the password hash:
   ```bash
   npm run db:migrate
   npm run db:seed
   ```

## Run

```bash
npm run dev
```

Vite runs at `http://localhost:5173`, the API at `http://localhost:5174`.

## Database (Prisma)

### LoginAudit (login audit)

The `LoginAudit` table stores all login attempts (success/failure, IP, User-Agent).

Quick view via Prisma Studio:

```bash
npx prisma studio
```

SQL query example:

```sql
SELECT *
FROM "LoginAudit"
ORDER BY "createdAt" DESC;
```

## Extending the User model

If you added a `User` model and want to extend it (for example, with a `bio` field),
update the Prisma schema and apply the changes to the database.

1. Update `prisma/schema.prisma` by adding the field:
   ```prisma
   model User {
     id        Int      @id @default(autoincrement())
     email     String   @unique
     bio       String?  // new field
     createdAt DateTime @default(now())
     updatedAt DateTime @updatedAt
   }
   ```

2. Locally with migrations:
   ```bash
   npm run db:migrate
   ```

3. In Docker/CI mode (fast run without migrations):
   ```bash
   npx prisma db push
   ```

4. Update seeds if you need to populate new fields: `prisma/seed.ts`.

5. Regenerate Prisma Client if needed:
   ```bash
   npx prisma generate
   ```

Important: if production uses migrations, update only through them
and avoid `db push`.

### Quick view and edits via Prisma Studio

```bash
npx prisma studio
```

A web UI for the `AuthSecret` table will open. You can view records,
delete them, or manually edit `passwordHash`.

If the database is running in Docker and available at `localhost:5432`, you can pass the URL
explicitly:

```bash
npx prisma studio --url "postgresql://postgres:postgres@localhost:5432/exampleauth?schema=public"
```

### View/edit via psql

Connect to the DB using `DATABASE_URL`, then:

```sql
SELECT * FROM "AuthSecret";
```

Delete a record:

```sql
DELETE FROM "AuthSecret" WHERE id = 1;
```

Update the password hash (bcrypt hash required):

```sql
UPDATE "AuthSecret" SET "passwordHash" = '<bcrypt-hash>' WHERE id = 1;
```

### Update the password the standard way

The simplest way to change the password is to update `AUTH_PASSWORD` in `.env` and
rerun the seed:

```bash
npm run db:seed
```

## API

- `POST /api/login` — accepts `{ password }`, sets a cookie and returns `csrfToken`
- `GET /api/me` — checks the current session and returns `csrfToken`
- `POST /api/logout` — clears the cookie, requires `x-csrf-token`

## Quick start (Docker / CI/CD)

Build and run in a single container, which starts the API and serves the built client.

```bash
docker compose up --build
```

After startup the app is available at `http://localhost:5174`.

Important: the container uses `prisma db push` and `prisma db seed` on startup
to quickly bring up the schema in CI/CD environments and for demos.

## Public release

- Do not store real passwords in the repository — use environment variables only.
- The `.env` file is ignored and not added to git.
