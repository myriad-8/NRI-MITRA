# Deploying NRI Mitra

NRI Mitra runs as a single Node.js + Express + Vite SPA service (`server.ts`) listening on `process.env.PORT` (`0.0.0.0`).

## 1. Environment Variables

Set these server-side environment variables in Render or Google Cloud Run:

| Variable | Required | Purpose |
| --- | --- | --- |
| `RESEND_API_KEY` | Yes | Resend API key for transactional admin & customer emails |
| `RESEND_FROM` | Yes | Sender identity (`NRI Mitra <onboarding@resend.dev>` for testing, or `NRI Mitra <notifications@nrimitra.app>` once domain is verified) |
| `NOTIFY_EMAIL` | Yes | Coordination desk recipient (`sahithikrishna040307@gmail.com`) |
| `SUPABASE_URL` | Yes (prod) | Supabase project URL (`https://<project-ref>.supabase.co`) |
| `SUPABASE_SERVICE_KEY` | Yes (prod) | Supabase service role key (server-side only; never expose to browser) |
| `ADMIN_PASSWORD` | Yes | Admin dashboard (`/admin`) sign-in password (server-side only) |
| `ADMIN_JWT_SECRET` | Yes | Secret key used to sign 12-hour `/admin` session tokens |

If `SUPABASE_URL` or `SUPABASE_SERVICE_KEY` is omitted, the server falls back to `data/store.json` (suitable for local development only).

## 2. Supabase Table Setup

Run this SQL in the Supabase SQL Editor before deploying:

```sql
create table if not exists public.records (
  collection text not null,
  id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (collection, id)
);
```

## 3. Deploy to Render

1. Create a new **Web Service** connected to your repository.
2. Set **Build Command**: `npm install && npm run build`
3. Set **Start Command**: `npm start`
4. Add the 7 environment variables listed above under **Environment**.
5. Deploy and verify `GET /api/health` returns `{ "ok": true, "storage": "supabase", "email": true }`.

## 4. Deploy to Google Cloud Run

1. Ensure the included `Dockerfile` is at the repository root (exposes port `8080`).
2. Build and deploy from source:
   ```bash
   gcloud run deploy nri-mitra \
     --source . \
     --region asia-south1 \
     --allow-unauthenticated \
     --set-env-vars RESEND_API_KEY=...,RESEND_FROM="NRI Mitra <notifications@nrimitra.app>",NOTIFY_EMAIL=sahithikrishna040307@gmail.com,SUPABASE_URL=...,SUPABASE_SERVICE_KEY=...,ADMIN_PASSWORD=...,ADMIN_JWT_SECRET=...
   ```
3. Verify `GET /api/health` on the Cloud Run service URL returns `{ "ok": true, "storage": "supabase", "email": true }`.
