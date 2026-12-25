# Free deployment: Vercel + Koyeb + Supabase

This application is deployed as three services:

| Service | Platform | Purpose |
| --- | --- | --- |
| `frontend/` | Vercel | React/Vite dashboard |
| `backend/` | Koyeb | Go API, monitor scheduler, and notification worker |
| PostgreSQL | Supabase | Persistent application data |

The backend must stay running because it performs scheduled monitoring. Do not deploy it as a Vercel function.

## 1. Create the Supabase database

1. Create a Supabase project.
2. In **Project Settings → Database**, copy the PostgreSQL **URI** connection string.
3. Append `?sslmode=require` if it is not already present.

Keep this value private. It becomes Koyeb's `DATABASE_URL`; do not put it in the frontend or commit it to Git.

## 2. Deploy the backend to Koyeb

1. Push this repository to GitHub and create a Koyeb **Web Service** from that repository.
2. Set **Work directory** to `backend`.
3. Select the Dockerfile build method; the Dockerfile path is `Dockerfile` relative to that work directory.
4. Expose port `8080` with HTTP protocol.
5. Set the health-check path to `/health`.
6. Add these environment variables in Koyeb:

```env
PORT=8080
DATABASE_URL=postgresql://postgres:YOUR_DB_PASSWORD@db.YOUR_PROJECT_REF.supabase.co:5432/postgres?sslmode=require
JWT_SECRET=generate-a-unique-random-secret-of-at-least-32-characters
INITIAL_ADMIN_EMAIL=your-admin@example.com
INITIAL_ADMIN_PASSWORD=use-a-strong-password-of-at-least-8-characters
FRONTEND_URL=https://YOUR_VERCEL_PROJECT.vercel.app
CORS_ALLOWED_ORIGINS=https://YOUR_VERCEL_PROJECT.vercel.app
```

Koyeb runs migrations and creates the initial administrator automatically on startup. Save the generated public backend URL, for example `https://your-api.koyeb.app`.

## 3. Deploy the frontend to Vercel

1. Import the same GitHub repository in Vercel.
2. Set **Root Directory** to `frontend`.
3. Vercel detects Vite automatically; the build command is `npm run build` and output directory is `dist`.
4. Add this production environment variable before deploying:

```env
VITE_API_URL=https://your-api.koyeb.app/api/v1
```

5. Deploy. The `frontend/vercel.json` rewrite keeps React routes working on page refresh.
6. Copy the Vercel URL and update both `FRONTEND_URL` and `CORS_ALLOWED_ORIGINS` in Koyeb. Redeploy the backend.

## Verify

Open `https://your-api.koyeb.app/health`; it should return `{ "status": "ok" }`. Then open the Vercel URL and sign in using the initial administrator account.

## Free-tier notes

Supabase free projects have a 500 MB database and may pause after prolonged inactivity. Koyeb provides one free web service; confirm its current limits before relying on it for production monitoring. Use paid services and backups for important monitoring data.
