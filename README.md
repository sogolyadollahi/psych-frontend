# Psych Frontend

A responsive Next.js application for the [Psych FastAPI backend](https://github.com/sogolyadollahi/psych). The frontend connects to authenticated API endpoints for workout logging, nutrition tracking, food scanning, supplement reminders, and body-progress records.

## Product scope

- **Authentication:** registration, login, session restoration, protected routes, and sign-out.
- **Overview:** daily metrics, a seven-day workout chart, nutrition totals, consistency indicators, and today's records.
- **Workouts:** create, review, edit, and delete workout sessions.
- **Nutrition:** create meals, search USDA foods, calculate nutrition for a gram quantity, and manage meal items.
- **Food scanner:** upload a food image, review AI-detected names, choose a USDA candidate, and add the measured food to a meal.
- **Supplements:** create reminders, pause/reactivate entries, and delete records.
- **Progress:** record and edit body measurements, review measurement history, and view available change analytics.
- **Statistics:** query date-filtered workout, nutrition, and body-measurement records from the backend.
- **Settings:** view and update the user profile, change the account password, and permanently delete the account.

The scanner deliberately separates visual recognition from nutrition lookup: detected food names are suggestions; nutrition values are retrieved from the selected USDA record.

## Stack

- Next.js 15 App Router
- React 19 and TypeScript
- Tailwind CSS v4 (with application-specific CSS)
- TanStack Query for server state and cache invalidation
- Lucide React icons
- FastAPI backend and PostgreSQL

## Requirements

- Node.js 20.9+
- npm
- Psych API running locally

## Local setup (Windows PowerShell)

```powershell
git clone https://github.com/sogolyadollahi/psych-frontend.git
cd psych-frontend
Copy-Item .env.example .env.local
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The default API host is `http://127.0.0.1:9000`, matching the backend Docker Compose mapping (`9000:8000`). The API client appends `/api/v1` automatically, so either the host root or a URL already ending in `/api/v1` is accepted.

If you run Uvicorn directly on port 8000, set the value in `.env.local`:

```env
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000
```

Restart the Next.js dev server after changing environment variables.

## Backend setup

Follow the setup instructions in the [Psych backend repository](https://github.com/sogolyadollahi/psych). For Docker Compose, configure its private `.env.docker` file and start the API:

```powershell
docker compose up --build
```

The backend should respond at `http://127.0.0.1:9000/health`. The frontend requires the backend CORS allowlist to include `http://localhost:3000` (and/or `http://127.0.0.1:3000`, depending on the URL used in the browser).

Food search and scanner candidate lookup also depend on the backend's USDA configuration. Image detection depends on the configured backend AI provider.

## Quality checks

Run these before opening a pull request or deploying:

```powershell
npm run typecheck
npm run lint
npm run build
```

## Authentication and security notes

The current backend returns a JWT access token. The frontend keeps it in `sessionStorage`, restores the session within the same browser tab, and validates it through `GET /auth/me`.

This is an explicit MVP trade-off, not a production security claim: JavaScript can access `sessionStorage`. A public deployment should use a backend-supported `HttpOnly`, `Secure`, `SameSite` cookie session (with an appropriate CSRF strategy) or another reviewed token architecture. Do not expose backend secrets or USDA/AI provider keys through `NEXT_PUBLIC_*` variables.

## Project structure

```text
src/
├── app/
│   ├── food-scanner/
│   ├── nutrition/
│   ├── progress/
│   ├── settings/
│   ├── statistics/
│   ├── supplements/
│   ├── workouts/
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── app-sidebar.tsx
│   ├── auth-provider.tsx
│   ├── auth-guard.tsx
│   └── providers.tsx
└── lib/
    ├── api.ts
    └── contracts.ts
```

## Current limitations

- No deployed public demo is included in this repository; the app is intended to run with a separately configured Psych API.
- The current authentication token storage is suitable only as an interim MVP approach.
- Reminder schedules are processed by the backend, but the current notification provider only logs reminders on the server; push/email delivery is not configured.
- The current workout and progress PATCH schemas do not support clearing nullable measurement/calorie values after they have been set; the UI preserves those values when an edit field is left blank.
- Food scanning quality depends on the selected backend detector and its configuration.
- Analytics are limited to the data returned by the backend; the frontend does not invent targets or measurements.

## Portfolio walkthrough

A useful demonstration sequence is:

1. Register and sign in to show the protected application flow.
2. Log a workout and review the dashboard's seven-day activity summary.
3. Create a meal, search the USDA database, calculate macros for a selected quantity, and add the item.
4. Scan a meal image, select a detected food and a USDA candidate, then add it to the meal.
5. Create a supplement reminder and pause/reactivate it.
6. Save body measurements and review the history and available analytics.

This project demonstrates frontend integration with a separately developed API, typed request/response contracts, authenticated data fetching, mutation-driven cache invalidation, form validation, and responsive application navigation.
