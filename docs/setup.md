# Setup

How to run Binder Exchange on your machine, or host a copy for your own
playgroup. For what the app *is*, see the [README](../README.md).

## 1. Postgres

The app runs on a [Railway](https://railway.app) Postgres database, in the
same Railway project as the API.

1. In your Railway project, click **+ New → Database → PostgreSQL**.
2. Open the database and turn on public networking (**Settings →
   Networking**) so you can reach it from your machine.
3. Copy its connection URLs (**Connect**, or the **Variables** /
   **Settings → Connection** section, depending on the Railway UI):
   - **`DATABASE_PUBLIC_URL`** — `postgresql://postgres:…@….proxy.rlwy.net:<port>/railway`.
     Use this one locally and for `psql`.
   - **`DATABASE_URL`** — `…@postgres.railway.internal:5432/railway`. Only
     works inside Railway; the API service uses this one (see Deploy).

The database name is `railway`, not your project name. Any other Postgres
works too (local, Supabase, Neon); the API turns TLS on for hosts reached
over the internet and off for `*.railway.internal` and `localhost`.

## 2. Migrations

Run the files in `server/migrations/` **in order** with `psql` and the
public URL (install the client tools with
`winget install -e --id PostgreSQL.PostgreSQL.18`, or use the database's
**Console** tab in Railway):

```
psql "<DATABASE_PUBLIC_URL>" -v ON_ERROR_STOP=1 -f server/migrations/001_init.sql
```

…then `002` through `009` the same way. There is no `007`; the numbering
skips it. That creates traders, binders, the Scryfall cache, trades,
comments, notifications, profile settings (`display_name`, `phone`,
notification toggles), and named wishlists (`009`).

## 3. API

```
cd server
npm install
cp .env.example .env
```

In `.env`:

- `DATABASE_URL` — the database's public URL (`DATABASE_PUBLIC_URL`)
- `JWT_SECRET` — a long random string, e.g.
  `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
- `ADMIN_SIGNUP_CODE` — optional. Anyone who enters it at register becomes
  an admin. Leave blank to disable that path (you can still promote someone
  with the SQL in `003_add_admin.sql`).

```
npm run dev
```

`http://localhost:3001/api/health` should return `{"ok":true}`.

## 4. Client

```
cd client
npm install
npm run dev
```

Open the URL it prints (usually `http://localhost:5173`). Vite proxies
`/api` to the Express server.

Register a name, then open an incognito window and register a second
trader. Import or type a few cards, then open **Trades** for matches.

Traders created before passwords existed can use **Forgot password** on
the sign-in screen to claim their name. Signed-in users change their own
password from Profile; admins can reset someone else’s from that trader’s
screen.

## Deploy

Deploy the API first so the client has a URL.

1. Push this repo to GitHub.
2. Host `server/` on Railway, in the same project as the database. Set
   `DATABASE_URL` to `${{Postgres.DATABASE_URL}}` (the private network
   URL — no egress, no TLS needed; pick your database from the `${{`
   dropdown if it isn't named Postgres), plus `JWT_SECRET`,
   `ALLOWED_ORIGINS` (your frontend origin), and optionally
   `ADMIN_SIGNUP_CODE`.
3. Host `client/` (Vercel, Netlify, etc.). Set `VITE_API_URL` to the API
   origin (`https://…`, no trailing slash).
4. Confirm `ALLOWED_ORIGINS` matches the frontend URL, then redeploy the
   API if you had a placeholder.

Cardmarket EUR prices live in `scryfall_cards` and refresh with
`cd server && npm run refresh-prices`. On Railway, a second service with
start command `node src/jobs/refreshPrices.js` and cron `0 4 * * *` does
the same (`DATABASE_URL` only). The cache also fills when someone saves a
binder.

## Backups

Railway's automatic backups need the Pro plan. Otherwise, take a dump now
and then with the public URL and keep it somewhere private (it holds
password hashes and phone numbers, so never commit it):

```
pg_dump "<DATABASE_PUBLIC_URL>" --no-owner --no-privileges --schema=public -f binder-exchange-backup.sql
```

Restore into an empty database with
`psql "<url>" -v ON_ERROR_STOP=1 --single-transaction -f binder-exchange-backup.sql`.
If it stops on `schema "public" already exists`, delete the
`CREATE SCHEMA public;` line near the top of the dump and run it again.
