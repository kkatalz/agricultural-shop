# Agricultural Shop API

**REST API for a catalogue of agricultural spare parts.**

Parts belong to a category, carry OEM codes and photos, and are linked to the machines they fit.
Anyone can browse and search; an admin token is required to change anything.

Express 4 + TypeScript, Prisma 7 over SQLite, JWT auth with rotating refresh tokens.

## Docs

|                        |                                                 |
| ---------------------- | ----------------------------------------------- |
| **Swagger UI (live)**  | https://agricultural-shop.onrender.com/api/docs |
| **Swagger UI (local)** | http://localhost:3003/api/docs                  |

Log in with `POST /api/auth/login`, click **Authorize**, paste the `accessToken` - then the
admin-only endpoints are callable straight from the page.

### Demo accounts

| Role                | Email                 | Password                                                                              |
| ------------------- | --------------------- | ---------------------------------------------------------------------------------------------- |
| ADMIN           | `admin@example.com`     | admin12345                            |
| CUSTOMER           | `user@gmail.com` | userpassword |

> Render's free tier sleeps after ~15 minutes idle. The first request can take a minute to wake it.

## Running locally

```bash
npm install
cp .env.example .env    # fill in the JWT secrets and admin credentials
npm run setup           # prisma generate + migrate deploy + seed
npm run dev             # http://localhost:3003
```

| Script (package.json) | Does                                                               |
| --------------------- | ------------------------------------------------------------------ |
| `dev`                 | Watch mode via `ts-node-dev`                                       |
| `setup`               | Generate the Prisma client, apply migrations, seed                 |
| `build`               | `tsc` into `dist/`                                                 |
| `start`               | Production entry: `migrate deploy`, seed, run `dist/src/server.js` |
| `db:migrate`          | `prisma migrate dev` - only after editing `schema.prisma`          |
| `db:seed`             | Re-run the seed (idempotent, all upserts)                          |
| `db:studio`           | Browse the database in a GUI                                       |

## Auth

Two roles, checked by `requireAuth` then `requireRole('ADMIN')`:

| Role         | Can                                                                    |
| ------------ | ---------------------------------------------------------------------- |
| **Anyone**   | Read parts, categories, machines and compatibilities; register; log in |
| **CUSTOMER** | The same, plus log out                                                 |
| **ADMIN**    | Everything, including all writes                                       |

`POST /auth/refresh` revokes the refresh token it receives and issues a fresh pair, so each
refresh token works exactly once. Refresh tokens are stored in the database and can be revoked;
access tokens are short-lived and stateless.

## Endpoints

All paths are under `/api`. 🔒 marks admin-only.

| Resource            | Endpoints                                                                                                                                                         |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Auth**            | `POST /auth/register` · `/auth/login` · `/auth/refresh` · `/auth/logout`                                                                                          |
| **Parts**           | `GET /parts` (filter by category, machine, search, price range) · `GET /parts/{id}` · `GET /parts/search/oem/{code}` · 🔒 `POST` · `PATCH` · `DELETE /parts/{id}` |
| **Photos**          | 🔒 `POST /parts/{id}/photos` (multipart) · 🔒 `DELETE /parts/photos/{id}`                                                                                         |
| **Categories**      | `GET /categories` · `GET /categories/{id}` · 🔒 `POST` · `PATCH` · `DELETE`                                                                                       |
| **Machines**        | `GET /machines` · `GET /machines/{id}/parts` · 🔒 `POST /machines`                                                                                                |
| **Compatibilities** | `GET /compatibilities` · 🔒 `POST` · `PATCH` / `DELETE /compatibilities/{partId}/{machineId}`                                                                     |

Successful responses are wrapped in `{ "data": ... }`, except `/auth/*`, which returns the token
pair at the top level. Errors are `{ "error": "message" }`, with a `details[]` array on validation
failures.

## Project structure

```
src/
├── server.ts        listen
├── app.ts           middleware, Swagger UI, routes
├── config/env.ts    zod-validated environment
├── routes/          URL → middleware chain → controller
├── controllers/     parse params, call a service, set the status code
├── services/        business rules and Prisma queries
├── schemas/         zod request schemas (validation *and* docs)
├── middleware/      auth, validate, upload, error handling
├── docs/            OpenAPI document, generated from the zod schemas
└── lib/             Prisma client, JWT helpers

prisma/
├── schema.prisma    models
├── migrations/      versioned SQL
└── seed.ts          admin user, 5 categories, 12 parts, 5 machines
```

The Swagger page is generated with `@asteasolutions/zod-to-openapi`, reusing the same schemas from
`src/schemas/` that `validate()` runs on every request - so the documented rules and the enforced
rules cannot drift apart.

## Tech stack

|            |                                                         |
| ---------- | ------------------------------------------------------- |
| Runtime    | Node.js 22, TypeScript 5.7                              |
| Framework  | Express 4                                               |
| Database   | SQLite via Prisma 7 with the libSQL adapter             |
| Validation | zod                                                     |
| Auth       | `jsonwebtoken`, `bcrypt`                                |
| Uploads    | `multer`, images to local disk                          |
| Docs       | `swagger-ui-express` + `@asteasolutions/zod-to-openapi` |
| Hosting    | Render                                                  |

## Known limitations

- **Data on Render is not persistent.** At free tier `dev.db` is
  recreated and re-seeded on every deploy and restart. Anything created through the live API
  disappears with it. Hosting db would fix it.
- **Uploaded photos disappear the same way**, and the three photo rows in the seed point at files
  that only ever existed locally, so those URLs 404.
- **No tests or CI yet.**

## About
 Written by [Zlata Karbovska](https://github.com/kkatalz).
