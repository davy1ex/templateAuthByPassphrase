# exampleAuth

Небольшой пример личного кабинета с авторизацией по заранее известному паролю.
Пароль хранится в PostgreSQL в виде bcrypt-хеша, а сессия выдаётся через HttpOnly cookie.

## Где хранится пароль

- Исходный пароль задаётся через переменную окружения `AUTH_PASSWORD`.
- При запуске seeder (`prisma/seed.ts`) хеширует пароль (bcrypt) и сохраняет его
  в таблицу `AuthSecret` (см. `prisma/schema.prisma`).
- В БД хранится только хеш пароля, plaintext не сохраняется.

## Frontend

- UI написан на React (Vite + TypeScript).
- В Docker-режиме сервер отдаёт собранный React-бандл из `dist/`.

## Временное хранение сессий

- Сессии хранятся в памяти процесса Node.js (in-memory Map).
- Реализация: `server/services/sessionStore.ts`.
- TTL задаётся через `SESSION_TTL_MINUTES`, по умолчанию 60 минут.
- После перезапуска контейнера/процесса активные сессии сбрасываются.

## Роутинг

### Frontend

- Используется React Router (`react-router-dom`).
- Публичный экран: `PublicPage` на `/` с коротким описанием и кнопкой «Войти».
- Страница входа: `/login` (отображается, когда `authenticated = false`).
- Приватный экран: `/dashboard` с `Dashboard`, защищён через `RequireAuth`.
- Статус авторизации берётся из `GET /api/me` при старте приложения.

### Backend

- `POST /api/login` — публичный эндпойнт, принимает пароль, выдаёт сессию (cookie) и CSRF-токен.
- `GET /api/me` — публичный эндпойнт, возвращает `authenticated` и CSRF-токен для текущей cookie.
- `POST /api/logout` — очищает сессию, требует заголовок `x-csrf-token`.
- В Docker-режиме включается отдача статического клиента и fallback на `index.html`
  для всех прочих маршрутов (SPA-поведение).

## Поток данных (flow)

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

## Безопасность

- Rate limit и защита от brute-force для `POST /api/login`:
  - лимит по IP: `RATE_LIMIT_IP_PER_MIN` (по умолчанию 5/мин).
  - лимит по аккаунту: `RATE_LIMIT_ACCOUNT_PER_MIN` (по умолчанию 20/мин).
- CSRF (synchronizer token) для cookie-сессий:
  - токен выдаётся при успешном `POST /api/login`;
  - `GET /api/me` возвращает актуальный токен для активной сессии;
  - для state-changing запросов нужен заголовок `x-csrf-token` (настраивается через `CSRF_HEADER_NAME`).
- Аудит логина:
  - все попытки входа записываются в таблицу `LoginAudit` (успех/ошибка, IP, User-Agent).

## Возможные расширения (production-ready)

- Пользователи и роли: добавить модели `User`, `Role`, `UserRole` и RBAC-проверки.
- Хранилище сессий: вынести сессии в Redis/DB, чтобы не терять их при рестарте.
- Безопасность: WAF/IPS, проверка подозрительных IP, 2FA.
- UX аутентификации: восстановление пароля, смена пароля, подтверждение email.
- Провайдеры входа: OAuth (Google/GitHub), SSO, magic link.
- Наблюдаемость: метрики, алерты, трейсинг, журналирование auth-событий.

## Требования

- Node.js 20+
- PostgreSQL

## Конфиг и доки

### Переменные окружения

Все используемые переменные вынесены в `env.example`. Скопируйте его в `.env` и
измените значения под своё окружение.

Дополнительные настройки безопасности:

- `RATE_LIMIT_IP_PER_MIN` — лимит логинов по IP (в минуту).
- `RATE_LIMIT_ACCOUNT_PER_MIN` — лимит логинов по аккаунту (в минуту).
- `CSRF_HEADER_NAME` — имя заголовка для CSRF-токена.

### Сценарии деплоя

#### Локально (Node.js + Postgres)

1. Скопировать `env.example` в `.env` и заполнить `DATABASE_URL` и `AUTH_PASSWORD`.
2. Выполнить миграции и сид:
   ```bash
   npm run db:migrate
   npm run db:seed
   ```
3. Запустить:
   ```bash
   npm run dev
   ```

#### Docker Compose (один контейнер для API + клиента)

```bash
docker compose up --build
```

Сервер отдаёт собранный клиент и API на одном порту (`http://localhost:5174`).

#### CI/CD (быстрый прогон демо)

- Используется `docker compose up --build` с `prisma db push` и `prisma db seed` на старте контейнера.
- Подходит для демо/preview-стендов; для продакшена лучше использовать миграции и внешний сторадж сессий.

## Quick start (локально)

1. Установить зависимости:
   ```bash
   npm install
   ```

2. Создать `.env` (пример лежит в `env.example`):
   ```bash
   cp env.example .env
   ```

3. Настроить `DATABASE_URL` и пароль в `.env`:
   ```env
   DATABASE_URL="postgresql://postgres:postgres@localhost:5432/exampleauth?schema=public"
   AUTH_PASSWORD="your-secret-password"
   ```

4. Применить миграции (включая новые таблицы, например `LoginAudit`) и создать хеш пароля:
   ```bash
   npm run db:migrate
   npm run db:seed
   ```

## Запуск

```bash
npm run dev
```

Vite запускается на `http://localhost:5173`, API — на `http://localhost:5174`.

## База данных (Prisma)

### LoginAudit (аудит входов)

Таблица `LoginAudit` хранит все попытки входа (успех/ошибка, IP, User-Agent).

Быстрый просмотр через Prisma Studio:

```bash
npx prisma studio
```

Пример запроса в SQL:

```sql
SELECT *
FROM "LoginAudit"
ORDER BY "createdAt" DESC;
```

## Расширение модели User

Если вы добавили модель `User` и хотите расширить её (например, полем `bio`),
нужно обновить схему Prisma и применить изменения к базе.

1. Обновите `prisma/schema.prisma`, добавив поле:
   ```prisma
   model User {
     id        Int      @id @default(autoincrement())
     email     String   @unique
     bio       String?  // новое поле
     createdAt DateTime @default(now())
     updatedAt DateTime @updatedAt
   }
   ```

2. Локально с миграциями:
   ```bash
   npm run db:migrate
   ```

3. В Docker/CI-режиме (быстрый прогон без миграций):
   ```bash
   npx prisma db push
   ```

4. Обновите сиды, если нужно заполнить новые поля: `prisma/seed.ts`.

5. Перегенерируйте Prisma Client при необходимости:
   ```bash
   npx prisma generate
   ```

Важно: если в продакшене используются миграции, обновляйте только через них
и избегайте `db push`.

### Быстрый просмотр и правки через Prisma Studio

```bash
npx prisma studio
```

Откроется веб-интерфейс для таблицы `AuthSecret`. В нём можно посмотреть записи,
удалить их или вручную изменить `passwordHash`.

Если база запущена в Docker и доступна на `localhost:5432`, можно указать URL
явно:

```bash
npx prisma studio --url "postgresql://postgres:postgres@localhost:5432/exampleauth?schema=public"
```

### Просмотр/изменение через psql

Подключитесь к базе через `DATABASE_URL`, затем:

```sql
SELECT * FROM "AuthSecret";
```

Удалить запись:

```sql
DELETE FROM "AuthSecret" WHERE id = 1;
```

Изменить хеш пароля (нужен bcrypt-хеш):

```sql
UPDATE "AuthSecret" SET "passwordHash" = '<bcrypt-hash>' WHERE id = 1;
```

### Обновить пароль стандартным способом

Самый простой способ сменить пароль — обновить `AUTH_PASSWORD` в `.env` и заново
выполнить сид:

```bash
npm run db:seed
```

## API

- `POST /api/login` — принимает `{ password }`, устанавливает cookie и возвращает `csrfToken`
- `GET /api/me` — проверяет текущую сессию и возвращает `csrfToken`
- `POST /api/logout` — очищает cookie, требует `x-csrf-token`

## Quick start (Docker / CI/CD)

Сборка и запуск одним контейнером, внутри которого поднимается API и отдается собранный клиент.

```bash
docker compose up --build
```

После запуска приложение доступно на `http://localhost:5174`.

Важно: контейнер использует `prisma db push` и `prisma db seed` при старте,
чтобы быстро поднять схему в окружениях CI/CD и для демо.

## Публикация в открытый доступ

- Не храните реальные пароли в репозитории — используйте только переменные окружения.
- Файл `.env` игнорируется и не добавляется в git.
