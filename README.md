# Breathe Easy

A responsive air-quality companion for families in Indian cities. It combines live outdoor air estimates with practical home routines, a flexible daily planner, private family notes, and cautious AI explanations.

## Architecture and data model

The frontend and API are independent applications. The browser never calls air-data or AI providers directly and never receives provider secrets.

```text
React + Vite + TypeScript
  ├─ React Router; lazy-loaded feature pages
  ├─ Centralized cookie-aware API client
  └─ Open-Meteo data only through the API
             │
             ▼
Express + TypeScript
  ├─ Authentication, validation, security middleware
  ├─ Controllers / routes / Zod validators
  ├─ Open-Meteo geocoding / air-quality / weather service
  ├─ In-memory short-lived response cache
  └─ Gemini assistant integration (optional)
             │
             ▼
Neon PostgreSQL + Prisma
  ├─ User
  ├─ FavoriteLocation (owned by User)
  ├─ FamilyMember (owned by User)
  └─ ChecklistItem (owned by User)
```

All private database queries are scoped to the authenticated user. Family records deliberately store only a display name, broad age band, and optional sensitivity tags—not dates of birth, diagnoses, or medical records. Favourites and checklist state are private as well.

## Features

- **Dashboard:** Current US AQI, PM2.5, PM10, weather, recent hourly trend, and practical next steps.
- **Live air:** Search places, inspect live pollutant estimates and a 24-hour chart, and save private favourite locations.
- **Daily planner:** Flexible school, exercise, and ventilation guidance based on the current reading; it does not promise a universally safe hour.
- **Indoor air:** Room-by-room suggestions and a persistent, interactive household checklist.
- **Family profiles:** Optional, private family context for planning.
- **Low-emission travel:** A simple trip note with public transit, carpool, and active travel options. It does not claim to calculate routes or emissions.
- **Assistant:** Gemini-powered Q&A through the backend, with an explicitly labeled general fallback when Gemini is not configured. It must not invent readings or diagnose illness.
- **In-app air notes:** Current AQI and a recent rising-trend note when supported by available hourly readings. The app does not send push notifications or monitor in the background.
- **Google sign-in:** Server-side OAuth 2.0 authorization-code flow with PKCE and state validation. Verified Google emails are linked to an existing account or create a new account.
- **Light and dark themes:** Starts with the device preference, follows system changes until a theme is chosen, and remembers the user's choice.

## AQI and data limitations

Outdoor readings come from the Open-Meteo Air Quality API and are cached in backend memory for 10 minutes; place searches are cached for one hour. No air-quality API key is required. Weather observations come from Open-Meteo Forecast API.

The AQI displayed is **US AQI**, not the Indian CPCB National AQI scale. It is an estimate for the selected coordinates and may not represent street-level conditions or an official advisory. The app never fills missing readings with fabricated values: it shows an unavailable state and a retry action instead. Use CPCB or local authority advisories for important decisions.

Gemini is optional. Set `GEMINI_API_KEY` in `backend/.env` to enable generated answers; the default `GEMINI_MODEL` is `gemini-3.5-flash-lite`. If the key is empty, the assistant returns a clearly labeled general fallback rather than pretending to answer from live air data. After changing either setting, restart the backend. Provider status and model failures are logged in the backend terminal without logging the API key.

## Google sign-in setup

Google sign-in is optional. Configure the OAuth client only in the backend; never put the client secret in a frontend environment file.

1. In Google Cloud Console, select or create a project and enable the **Google Identity** / OAuth consent setup.
2. Configure the OAuth consent screen. Choose **External** for regular Google accounts. While the app is in testing, add the Google accounts that are allowed to sign in under **Test users**.
3. Create an OAuth client ID with application type **Web application**.
4. Add the local frontend origin `http://localhost:5173` as an authorized JavaScript origin.
5. Add this exact authorized redirect URI:

   ```text
   http://localhost:4000/api/auth/google/callback
   ```

6. Copy the client ID and client secret into `backend/.env`:

   ```env
   GOOGLE_CLIENT_ID="your-client-id.apps.googleusercontent.com"
   GOOGLE_CLIENT_SECRET="your-client-secret"
   GOOGLE_CALLBACK_URL="http://localhost:4000/api/auth/google/callback"
   ```

7. Apply the schema update to the configured database and restart the API:

   ```powershell
   cd backend
   npx prisma generate
   npx prisma migrate deploy
   npm run dev
   ```

The frontend needs no Google credentials; its Google button sends the browser to the backend OAuth start route. On production, add the production callback URL exactly as configured in `GOOGLE_CALLBACK_URL` to the Google OAuth client. For cross-site frontend/API hosting, use HTTPS and set `COOKIE_SECURE=true` and `COOKIE_SAME_SITE=none`; for same-site local development, keep `COOKIE_SECURE=false` and `COOKIE_SAME_SITE=lax`.

## Local setup

Requirements: Node.js 20+, npm, and a PostgreSQL database (Neon is supported).

### 1. Configure and migrate the backend

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Set `DATABASE_URL` to Neon's pooled connection string and `DIRECT_URL` to its direct connection string. Replace `JWT_SECRET` with a random value of at least 32 characters. `GEMINI_API_KEY` is optional.

```powershell
npx prisma generate
npx prisma migrate deploy
npm run dev
```

The API listens on `http://localhost:4000`; check `http://localhost:4000/api/health`.

### 2. Configure and run the frontend

In another terminal:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Vite proxies `/api` to `http://localhost:4000`. Open the URL printed by Vite, normally `http://localhost:5173`.

### Production configuration

- Set `FRONTEND_URL` to a comma-separated allowlist of exact frontend origins.
- If frontend and API are cross-site, set `COOKIE_SAME_SITE=none` and `COOKIE_SECURE=true` and serve both over HTTPS. For same-site HTTPS deployments, set `COOKIE_SECURE=true`; choose the appropriate `COOKIE_SAME_SITE`.
- Configure a strong `JWT_SECRET`, Neon connection strings, and (optionally) a Gemini key only in the backend environment.
- Build the frontend with `npm run build` in `frontend`; build the API with `npm run build` in `backend`.
- Run Prisma migrations as a deployment step using `npx prisma migrate deploy`.

## API outline

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | Health status |
| GET | `/api/air/search?q=` | Public, rate-limited | Geocode a place |
| GET | `/api/air/current?latitude=&longitude=` | Public, rate-limited | Live AQI, particulate estimates, hourly trend, and weather |
| POST | `/api/auth/register` | Public, rate-limited | Register and set an HTTP-only session cookie |
| POST | `/api/auth/login` | Public, rate-limited | Sign in |
| GET | `/api/auth/google` | Public, rate-limited | Start Google OAuth |
| GET | `/api/auth/google/callback` | Public, rate-limited | Complete Google OAuth and set session cookie |
| POST | `/api/auth/logout` | Public | Clear session cookie |
| GET | `/api/auth/me` | Session | Current user |
| GET / POST | `/api/account/favorites` | Session | List or save a favourite place |
| DELETE | `/api/account/favorites/:id` | Session | Remove an owned favourite |
| GET / POST | `/api/account/family` | Session | List or add family profiles |
| DELETE | `/api/account/family/:id` | Session | Remove an owned family profile |
| GET | `/api/account/checklist` | Session | Read household checklist |
| PUT | `/api/account/checklist/:key` | Session | Update one checklist item |
| POST | `/api/assistant/chat` | Session | Ask the backend assistant |

## Security and privacy

- Passwords are hashed with bcrypt; the signed JWT is kept in an HTTP-only cookie.
- Helmet, a CORS origin allowlist, JSON size limits, API/auth rate limits, and Zod validation are enabled.
- All saved records use user-scoped database operations and cascading ownership relations.
- Assistant/API secrets and provider requests stay on the backend.
- Never commit `.env` files or real user data. Review deployment cookie/CORS settings before exposing the API.

## Verification

GitHub Actions runs the Node test suite and both production builds on every push and pull request. The tests cover API-client requests with an injected fetch function, language selection and critical Hindi copy, and the assistant's voice-input browser selection, locale, and transcript parsing. These checks do not require a live API or microphone permission.

```powershell
cd backend
npm test
npm run build

cd ..\frontend
npm run build
```
