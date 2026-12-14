# AdonisJS Starter Template

A modern, full-stack starter template built with AdonisJS v6 and Inertia.js, featuring React 19, TypeScript, and Tailwind CSS. Includes authentication, teams & invitations, a blog, two-factor auth, session management, and an admin area with role-based page access.

## What's Included

### Backend (AdonisJS v6)

- **Framework**: AdonisJS v6 with TypeScript
- **Database**: Lucid ORM with SQLite (better-sqlite3); switchable to PostgreSQL, MySQL, etc.
- **Authentication**
  - Email/password login and logout with remember me
  - Password reset (forgot password flow with email tokens)
  - Google OAuth2 (Ally)
  - Redirect back to intended URL after login (e.g. paste a link → login → land on that page)
- **Two-factor authentication (2FA)**: TOTP setup, enable/disable, verify, recovery codes
- **Sessions**: Session tagging for “active sessions” list; view and revoke sessions (single or all) via Settings. Supports cookie or database session store.
- **Teams & invitations**
  - Teams (user-facing and “manager”/admin teams)
  - Team members and roles (owner, admin, member)
  - Invite by email with optional page-level access (dashboard, users, blog)
  - Join flow (authenticated or guest sign-up via invite link)
- **Blog**
  - Public: list and show posts by slug
  - Admin: CRUD for posts, categories, tags, authors (many-to-many)
- **Admin area**
  - Dashboard, Users (list/show/edit), Teams (members + invitations), Blog management
  - Page access: dashboard, users, blog (gated by team membership and `pages` on admin team)
- **Other**
  - Audits API (index, recent)
  - Notifications (in-app: list, mark read, delete)
  - Contact form (public)
  - Email verification and email-change verification
  - Rate limiting (global and per-route)
  - VineJS validation, Shield (CSRF), health checks (DB, memory, disk)

### Frontend (React + Inertia)

- **Stack**: React 19, TypeScript, Inertia.js, Vite 6
- **SSR**: Server-side rendering for Inertia
- **Styling**: Tailwind CSS
- **UI**: shadcn/ui (Radix primitives), Lucide icons, Sonner toasts
- **Pages**: Home, Login, Forgot/Reset password, Verify email(s), Contact; Dashboard, Settings (profile, password, 2FA, sessions, notifications); Admin (dashboard, users, teams, blog manage); Blog (public list/show); Teams (index, join invite)

## Project Structure

```
├── app/
│   ├── controllers/       # Auth, users, teams, team_invitations, sessions,
│   │                      # admin, admin_users, admin_teams, blog_*, two_factor,
│   │                      # notifications, audits, contact, health_checks
│   ├── middleware/        # auth, guest, silent_auth, admin, admin_page_access
│   ├── models/            # User, Team, TeamMember, TeamInvitation, BlogPost,
│   │                      # BlogCategory, BlogTag, BlogAuthor, Notification,
│   │                      # PasswordReset, SuperBaseModel, etc.
│   ├── services/          # email, google, notification, two_factor, admin_access, app.functions
│   ├── validators/        # auth, user, staff, team
│   ├── utils/             # page_access, user_agent_parser, vine helpers, etc.
│   ├── audit_resolvers/   # For audit metadata (user, IP, URL, user agent)
│   └── types/
├── config/                # auth, database, inertia, mail, session, shield, limiter, etc.
├── database/
│   ├── migrations/        # users, auth tokens, password_resets, remember_me,
│   │                      # rate_limits, audits, notifications, 2FA, teams,
│   │                      # team_members, team_invitations, blog_*, sessions
│   ├── factories/         # user, staff
│   └── seeders/           # user (and any custom seeders)
├── inertia/
│   ├── app/               # Inertia app entry (app.tsx, ssr.tsx)
│   ├── pages/             # React page components (admin, blog, settings, teams, etc.)
│   ├── components/        # dashboard (layout, sidebar, data-table), auth, ui, etc.
│   ├── emails/            # React Email templates
│   ├── hooks/             # useDisclosure, useTheme, useLocalStorage, etc.
│   └── lib/               # http client, error handling, date utils, etc.
├── start/
│   ├── routes.ts          # Web + API routes
│   ├── kernel.ts          # Middleware stack
│   ├── health.ts          # Health check definitions
│   └── env.ts             # Env validation
└── tests/
    ├── functional/        # auth.spec.ts, health.spec.ts
    └── unit/              # user.spec.ts
```

## Getting Started

### Prerequisites

- Node.js 22+
- npm 10+

### Quick setup

```bash
chmod +x setup.sh
./setup.sh
npm run dev
```

App: `http://localhost:3333`

### Manual setup

1. **Install and env**
   ```bash
   npm install
   cp .env.example .env
   node ace generate:key
   ```

2. **Database**
   ```bash
   node ace migration:run
   node ace db:seed    # optional: seed users
   ```

3. **Run**
   ```bash
   npm run dev
   ```

### Environment variables

See `.env.example`. Key options:

- `APP_KEY`, `NODE_ENV`, `PORT`, `HOST`
- `SESSION_DRIVER`: `cookie` or `database` (for session tagging/list/revoke with DB store)
- `LOG_LEVEL`, `LIMITER_STORE`
- SMTP / mail: `SMTP_*`, `FROM_EMAIL`, `NO_REPLY_EMAIL`
- Google OAuth: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- Drive: `DRIVE_DISK`

## API Overview

- **Auth**: `POST /api/v1/auth/login`, logout, forgot-password, reset-password, verify-email, 2FA endpoints
- **User**: `GET/PUT /api/v1/user/profile`, password, avatar, settings, sessions (list/revoke), account delete, 2FA
- **Teams**: `GET/POST /api/v1/teams`, `GET /api/v1/teams/:teamId/members`, `GET/POST /api/v1/teams/:teamId/invitations`
- **Team invitations**: `POST /api/v1/team-invitations/accept`
- **Notifications**: `GET/POST/DELETE /api/v1/notifications` (list, mark read, delete)
- **Audits**: `GET /api/v1/audits`, `GET /api/v1/audits/recent`
- **Contact**: `POST /api/v1/contact`

API docs (Swagger): **GET /docs** (RapiDoc UI).

## Email Templates

React Email templates live in `inertia/emails/`. Mail service: `app/services/email_service.ts`. Templates include: verify-email, forgot-password, reset-password, password-changed, team-invite, team-joined, contact, welcome, etc.

## Database

Default: SQLite (`config/database.ts`). To use PostgreSQL/MySQL: install the driver, update `config/database.ts` and `.env`.

## Testing

- **Japa** test runner.
- **Unit**: `tests/unit/` (e.g. user model).
- **Functional**: `tests/functional/` (auth, health).

```bash
npm test
```

## Configuration

- `config/auth.ts` – Auth guards, session
- `config/database.ts` – Connections
- `config/inertia.ts` – Inertia + shared props (e.g. page access)
- `config/session.ts` – Session driver (cookie/database)
- `config/shield.ts` – CSRF, CSP
- `config/limiter.ts` – Rate limits
- `config/mail.ts` – Mail
- `.env.test` – Test env

## Deployment

1. Set production env vars (including `APP_KEY`, `NODE_ENV=production`, DB, SMTP, etc.).
2. Build: `npm run build`
3. Migrate: `node ace migration:run`
4. Start: `npm start`

Use a process manager (e.g. PM2) and reverse proxy in production. Health: `GET /health`.

## Google OAuth2

1. [Google Cloud Console](https://console.cloud.google.com/) → your project → **API & Services** → **Credentials** → **OAuth consent screen** (configure scopes) → **Create OAuth client ID** (Web application).
2. Add redirect URI: `http://localhost:3333/google/callback` (use your production URL in prod).
3. Put **Client ID** and **Client secret** in `.env` as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
4. In production: set production callback URL, use production credentials, and publish the app in the OAuth consent screen audience if required.

[Short video walkthrough](https://www.youtube.com/shorts/WABhO9KsOpU).

## License

UNLICENSED
