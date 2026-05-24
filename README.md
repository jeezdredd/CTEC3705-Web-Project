# Student Course Hub

Deno + Oak + SQLite web app for CTEC3705 (Advanced Web Development). Shows UG and PG programmes to prospective students, collects interest registrations, and has an authenticated admin interface for editors.

## Run

```bash
cp .env.example .env
deno task migrate
deno task seed
deno task dev
```

Server: <http://localhost:8765> (set `PORT` in `.env` to change).

Default admin (from seed): `admin@studenthub.com` / `admin123` (override via `.env`).
Staff demo user: `staff@example.com` / `staff123`.

Seed loads **18 programmes, 36 modules, 18 staff**.

## Tasks

- `deno task dev` -- watch mode
- `deno task start` -- production
- `deno task migrate` -- apply schema
- `deno task seed` -- load demo data
- `deno task test` -- run tests

## Architecture

MVC. `src/models/` handles data access only (parametrised SQL). `src/views/` return HTML strings via the `html` tag (auto-escapes interpolations). `src/controllers/` handle HTTP. `src/middleware/` wraps each request (logger, session, csrf, auth, errors, security headers, static). `src/routes.ts` mounts everything. `src/main.ts` bootstraps Oak.

Visual style: **Academic Broadsheet** -- system serif typography, navy and burgundy colours, masthead with double rules, drop caps on lede paragraphs, CSS sub-grid for the year/module table.

## Where to look

| Topic                              | Primary files                                                                                                                                                      |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| MVC + routing + security           | `src/main.ts`, `src/routes.ts`, `src/controllers/public.ts`, `src/models/programme.ts`, `src/views/programmes.ts`, `src/lib/html.ts`                               |
| Auth + RBAC                        | `src/controllers/auth.ts`, `src/middleware/session.ts`, `src/middleware/auth.ts`, `src/middleware/csrf.ts`, `src/lib/crypto.ts`, `src/models/session.ts`           |
| SSR vs client-side updates         | `src/controllers/public.ts` (SSR `/programmes`), `src/controllers/interest.ts` (`POST /api/interest` JSON), `public/app.js`, `src/views/programmes.ts`             |
| Responsive + accessible UI         | `public/styles.css` (CSS grid, sub-grid, container queries, `:focus-visible`), `src/views/layout.ts` (semantic landmarks, skip link)                               |

## Security

- Parametrised SQL everywhere (`src/models/*`).
- HTML escape on every interpolation in `src/lib/html.ts`.
- CSRF: double-submit token on every POST.
- Sessions: server-stored, signed HMAC cookie, `HttpOnly; SameSite=Lax`.
- Passwords: PBKDF2-SHA256, 200 000 iterations, 16-byte salt, constant-time comparison.
- Headers: `Content-Security-Policy: default-src 'self'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: same-origin`.
- Rate limit on `/admin/login` and `/api/interest`.
- System fonts only -- no external font or CDN requests, CSP stays tight.

## Tests

```bash
deno task test
```

Covers parametrised SQL models, RBAC (anon gets 302, staff gets 403, admin gets 200), and HTML escape against `<script>` payloads.

## Author

Designed and built by **Sevastyan Che** -- [@jeezdredd](https://github.com/jeezdredd).
