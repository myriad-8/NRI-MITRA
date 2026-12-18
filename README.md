# NRI Mitra

NRI Mitra is a full-stack web application for NRI families who need verified, trusted local assistance in **Khammam, Kothagudem, and Palwancha (Telangana, India)** for parents and property back home.

It includes a multi-step service booking and UPI payment reference flow, automated transactional emails via **Resend**, persistent storage via **Supabase** (with automatic local JSON fallback in development), and a protected `/admin` dashboard for managing bookings, verifying payments, and assigning helpers.

## Tech Stack

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS
- **Backend:** Node.js, Express (`server.ts`), Helmet, `jose` (JWT admin auth)
- **Database:** Supabase REST API (`records` table) with local `data/store.json` fallback
- **Email:** Resend REST API

## Running Locally

### 1. Install dependencies

```bash
npm install
```

### 2. Configure `.env`

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

```dotenv
APP_URL="http://localhost:3000"

RESEND_API_KEY=re_your_api_key
RESEND_FROM="NRI Mitra <onboarding@resend.dev>"
NOTIFY_EMAIL="sahithikrishna040307@gmail.com"

SUPABASE_URL=
SUPABASE_SERVICE_KEY=

ADMIN_PASSWORD=your_admin_password
ADMIN_JWT_SECRET=your_random_jwt_secret
```

- If `SUPABASE_URL` or `SUPABASE_SERVICE_KEY` is left empty, the server automatically stores records locally in `data/store.json` for development.
- If `RESEND_API_KEY` is omitted, bookings still succeed and are saved, while email delivery is skipped until configured.

### 3. Start the development server

```bash
npm run dev
```

The app and API will be available at `http://localhost:3000`:

- Public site: `http://localhost:3000/`
- Admin dashboard: `http://localhost:3000/admin`
- Health check: `http://localhost:3000/api/health`

## Scripts

- `npm run dev` — Start Express + Vite development server on port `3000`
- `npm run lint` — Type-check the codebase with `tsc --noEmit`
- `npm run build` — Build the production frontend bundle into `dist/`
- `npm start` — Run the production server (`NODE_ENV=production tsx server.ts`)

## Deployment

See [DEPLOY.md](./DEPLOY.md) for Supabase table setup and deployment instructions for Render and Google Cloud Run.
