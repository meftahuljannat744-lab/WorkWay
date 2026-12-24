# Putting WorkWay online

One Node service serves both the website and the API. You also need a MySQL or MariaDB database.

## What you need
- A host that runs Node 22 or a Dockerfile, with a **persistent disk** (uploaded CVs and photos are files).
- A hosted **MariaDB** database. The migrations use MariaDB syntax, so MySQL 8 is not supported.

## Settings (environment variables on the host)
| Name | Value |
|---|---|
| `NODE_ENV` | `production` |
| `SERVE_FRONTEND` | `true` |
| `TRUST_PROXY` | `true` |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | from your database |
| `DB_SSL` | `true` if the database requires TLS |
| `JWT_SECRET` | a new random text of 32+ characters |
| `APP_BASE_URL` | the site's address, e.g. `https://your-app.example` |
| `UPLOAD_DIR` | a folder on the persistent disk, e.g. `/data/uploads` |
| `EMAIL_USER`, `EMAIL_APP_PASSWORD` | **required online**, or sign-up codes cannot be sent |
| `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL` | optional |
| `GOOGLE_CLIENT_ID` | optional; add the site's address as an authorised JavaScript origin |
| `SEED_DEMO_DATA` | `true` only if you want the demo jobs online (default `false` in production) |

## Build and start
- With Docker: the host builds the `Dockerfile`; mount the disk at `/data`.
- Without Docker: build command `npm run build`, start command `npm start` (both in the repository root).

The database is set up automatically on the first start. To make an admin, sign up on the site and then run
`UPDATE users SET role='ADMIN' WHERE email='you@example.com';` on the hosted database.
