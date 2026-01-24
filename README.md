# exampleAuth

A compact auth demo with admin user management, built to showcase email/password
sign-in, session cookies, and a minimal admin panel.

## Table of contents

- [Why it's created](#why-its-created)
- [Quick start](#quick-start)
  - [Prod](#prod)
  - [Dev](#dev)
- [Description](#description)
  - [Docs](#docs)
    - [Backend files](#backend-files)
    - [Routes (public vs private)](#routes-public-vs-private)
    - [Auth state (isAuth)](#auth-state-isauth)
    - [API](#api)
    - [Example: Posts CRUD (one User → many Posts)](#example-posts-crud-one-user--many-posts)
    - [Dashboard](#dashboard)
    - [Docker files](#docker-files)
    - [Database](#database)
      - [Tables and schema (Prisma)](#tables-and-schema-prisma)
      - [Export / import (Postgres)](#export--import-postgres)
    - [Data flow](#data-flow)
    - [Requirements](#requirements)

## Why it's created

- Provide a small, real-world auth template with roles and admin UI.
- Show email/password login, CSRF-protected sessions, and API + client split.
- Offer a quick Docker setup for demos and local development.

## Quick start

### Prod

1. Create env files:
   ```bash
   cp env.example .env
   ```
   Optional frontend overrides:
   ```bash
   cp frontend/env.example frontend/.env
   ```
2. Update `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`.
3. Start prod container:
   ```bash
   docker compose up --build
   ```

- App: `http://localhost:5174`
- Uses a single container: the frontend is built into a static bundle (`frontend/dist`)
  during the image build, and the API serves it from one port.

### Dev

1. Create env files:
   ```bash
   cp env.example .env
   ```
   Optional frontend overrides:
   ```bash
   cp frontend/env.example frontend/.env
   ```
2. Update `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`.
3. Start dev containers:
   ```bash
   docker compose -f docker-compose.dev.yml up --build
   ```

- Client: `http://localhost:5173`
- API: `http://localhost:5174`
- Two processes: Vite dev server + API (hot reload).
- If `5432` is busy: `DB_PORT=5433 docker compose -f docker-compose.dev.yml up --build`

## Description

The frontend is a Vite + React app with a public page, `/signin`, a protected
dashboard, and an admin panel for user CRUD. The backend is an Express API using
Prisma (Postgres) for users, roles, and audit logging. Sessions are stored in
memory and protected with CSRF tokens.

### Docs

- Environment: `env.example`
- Database schema: `backend/prisma/schema.prisma`
- Seed (first admin): `backend/prisma/seed.ts`
- Auth routes: `backend/server/routes/auth.ts`
- Admin routes: `backend/server/routes/adminUsers.ts`
- Session storage: `backend/server/services/sessionStore.ts`
- Admin UI: `frontend/src/pages/Admin.tsx`

#### Backend files

- `backend/docker/entrypoint.sh` — container startup: checks `DATABASE_URL`, runs Prisma
  `db push`, `generate`, `seed`, then starts `backend/dist/server/index.js`.
- `backend/server/middleware/csrf.ts` — validates CSRF token against the cookie session
  (401 without session, 403 on invalid token).
- `backend/server/middleware/rateLimit.ts` — login rate limits by IP and account
  (429 on exceed, `Retry-After` header).
- `backend/server/services/loginAudit.ts` — records login attempts in `LoginAudit`,
  logging failures never block auth.
- `backend/server/services/sessionStore.ts` — in‑memory Map of sessions, TTL, CSRF tokens,
  `create/get/delete`.
- `backend/server/services/users.ts` — user CRUD, email validation, password hashing, roles.
- `backend/server/settings.ts` — env-driven config (cookie name, CSRF header,
  TTL, rate limits).

#### Routes (public vs private)

- Public:
  - `POST /api/login`, `GET /api/me`.
- Private (auth):
- `POST /api/logout` — requires CSRF.
- Private (admin):
- `/api/admin/*` — requires `ADMIN` role + CSRF for write actions.
- Wiring: `backend/server/index.ts` mounts `authRouter` and `adminUsersRouter`.

#### Auth state (isAuth)

- Auth state is determined by the cookie session in `sessionStore`.
- The frontend reads status via `GET /api/me` and keeps `authenticated`/`role` in `useAuth`.

#### API

- `GET /api/health` → `{ ok: true }`
- `POST /api/login` — `{ email, password }`
  → `{ authenticated, csrfToken, csrfHeaderName, role }`
- `GET /api/me` → `{ authenticated, csrfToken?, csrfHeaderName?, role? }`
- `POST /api/logout` — CSRF header → `{ ok: true }`
- `GET /api/admin/users` → `{ users: [{ id, email, role, createdAt, updatedAt }] }`
- `POST /api/admin/users` — `{ email, password, role? }` → `{ user }`
- `PATCH /api/admin/users/:id` — `{ email?, password?, role? }` → `{ user }`
- `DELETE /api/admin/users/:id` → `{ ok: true }`

#### Example: Posts CRUD (one User → many Posts)

1. Schema (`backend/prisma/schema.prisma`):
   ```prisma
   model User {
     id     Int    @id @default(autoincrement())
     email  String @unique
     posts  Post[]
     // ...existing fields
   }

   model Post {
     id        Int      @id @default(autoincrement())
     title     String
     body      String?
     userId    Int
     user      User     @relation(fields: [userId], references: [id])
     createdAt DateTime @default(now())
     updatedAt DateTime @updatedAt
   }
   ```
2. Apply schema: `npm run db:migrate` (or `db:push` in dev docker).
3. Service layer: add `backend/server/services/posts.ts` with CRUD.
4. Routes: add `backend/server/routes/adminPosts.ts` and mount under `/api/admin/posts`.
5. UI: add a Posts section in `frontend/src/pages/Admin.tsx` (list/create/edit/delete).

Minimal API shape for admin:

| Method | Path | Body | Response | Notes |
| --- | --- | --- | --- | --- |
| GET | `/api/admin/posts` | - | `{ posts: [{ id, title, userId, createdAt }] }` | list posts |
| POST | `/api/admin/posts` | `{ title, body?, userId }` | `{ post }` | create post |
| PATCH | `/api/admin/posts/:id` | `{ title?, body?, userId? }` | `{ post }` | update post |
| DELETE | `/api/admin/posts/:id` | - | `{ ok: true }` | delete post |

#### Dashboard

- `frontend/src/pages/Dashboard.tsx` — a simple card with buttons,
  admin link shows when `role === 'ADMIN'`.
- To add a new table or edit existing fields:
  1. Update fields in `backend/prisma/schema.prisma`.
  2. Apply the schema (`npm run db:migrate` or `db:push` in dev docker).
  3. Update APIs/services (`backend/server/services/*`, `routes/*`).
  4. Update UI and React requests.

#### Docker files

- `Dockerfile` (prod build):
  - Builds frontend into `frontend/dist` and server into `backend/dist`.
  - Serves static client from the API process.
  - Edit to change base image, build steps, or what gets copied into the runtime image.
- `Dockerfile.dev` (dev build):
  - Installs dependencies and runs `npm run dev` for hot reload.
  - Edit to add extra dev tools or change the startup command.
- `docker-compose.yml` (prod runtime):
  - One app container + Postgres. Adjust ports, env, or volumes here.
- `docker-compose.dev.yml` (dev runtime):
  - App + Postgres with bind mounts. Adjust `DB_PORT`, env, or the startup command here.
- `backend/docker/entrypoint.sh` (prod startup):
  - Runs Prisma `db push`, `generate`, `seed`, then starts the server.
  - Edit if you want migrations instead of `db push`, or to remove seeding.

#### Database

- Connection URL is `DATABASE_URL` (set in `.env`, see `env.example`).
  Example: `postgresql://postgres:postgres@localhost:5432/exampleauth?schema=public`
- Docker: the DB runs on `localhost:${DB_PORT:-5432}`; the app container uses `db:5432`.

##### Tables and schema (Prisma)

```prisma
enum UserRole {
  ADMIN
  USER
}

model User {
  id           Int      @id @default(autoincrement())
  email        String   @unique
  passwordHash String
  role         UserRole @default(USER)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
}

model LoginAudit {
  id        Int      @id @default(autoincrement())
  createdAt DateTime @default(now())
  ip        String?
  userAgent String?
  success   Boolean
  reason    String?
}
```

##### Export / import (Postgres)

```bash
# export
pg_dump "$DATABASE_URL" > exampleauth_dump.sql

# import (drops and recreates schema)
psql "$DATABASE_URL" < exampleauth_dump.sql
```

#### Data flow

```mermaid
flowchart TD
  User[User] -->|"Open / or /signin"| Client[ReactApp]
  Client -->|"GET /api/me"| Api[ExpressApi]
  Api -->|"Read session cookie"| SessionStore[SessionStore]
  SessionStore -->|"Session ok?"| Api
  Api -->|"authenticated + csrfToken"| Client
  Client -->|"POST /api/login"| Api
  Api -->|"Compare passwordHash"| Database[Postgres]
  Database --> Api
  Api -->|"Set HttpOnly cookie + csrfToken"| Client
  Client -->|"GET /api/admin/users"| Api
  Api -->|"Check role in session"| SessionStore
  Client -->|"POST /api/logout (x-csrf-token)"| Api
  Api -->|"Delete session"| SessionStore
```

Relevant details:

- API endpoints:
  - `POST /api/login` — email + password, returns `csrfToken` and `role`, sets session cookie.
  - `GET /api/me` — session check, returns `authenticated`, `role`, and `csrfToken`.
  - `POST /api/logout` — clears session, requires CSRF header.
  - `GET /api/admin/users` — list users (admin only).
  - `POST /api/admin/users` — create user (admin only, CSRF).
  - `PATCH /api/admin/users/:id` — update role/password (admin only, CSRF).
  - `DELETE /api/admin/users/:id` — delete user (admin only, CSRF).
- Frontend routes:
  - `/` public landing.
  - `/signin` sign-in page.
  - `/dashboard` protected page after login.
  - `/admin` admin panel (admin only).
- Login security: rate limits (`RATE_LIMIT_IP_PER_MIN`, `RATE_LIMIT_ACCOUNT_PER_MIN`).
- CSRF header: `CSRF_HEADER_NAME` (default `x-csrf-token`).
- First admin is created from `ADMIN_EMAIL` + `ADMIN_PASSWORD` during seed.
## Requirements

- Node.js 20+
- PostgreSQL
