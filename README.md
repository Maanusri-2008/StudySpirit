# StudySprint

StudySprint is a full-stack study planner for organizing subjects, topics, timetables, revision sessions, Pomodoro study sessions, and progress. The client is a React/Vite SPA, the API is Express, and Supabase stores account and study data.

## Requirements

- Node.js 20.19 or newer
- npm
- A Supabase project

## Local setup

1. Install dependencies:

   ```sh
   npm ci
   npm ci --prefix server
   npm ci --prefix client
   ```

2. Create the server environment file:

   ```sh
   cp server/.env.example server/.env
   ```

   Set `SUPABASE_URL` and `SUPABASE_SECRET_KEY` to your Supabase project values. Replace `JWT_SECRET` with a random value; for example, generate one with `openssl rand -base64 48`.

3. If the API URL differs from the default, create `client/.env` from `client/.env.example` and set `VITE_API_URL`.

4. Start both apps from the repository root:

   ```sh
   npm run dev
   ```

   The client is at `http://localhost:5173` and the API is at `http://localhost:5000`.

Run either side separately with `npm run dev:client` or `npm run dev:server`. Run the server tests and production client build with:

```sh
npm test
npm run build
```

## Environment variables

### Server

| Variable | Required | Description |
| --- | --- | --- |
| `NODE_ENV` | No | Use `development` locally and `production` on Render. |
| `PORT` | No | API port. Defaults to `5000`; Render supplies this automatically. |
| `SUPABASE_URL` | Yes | Supabase project URL, such as `https://your-project.supabase.co`. |
| `SUPABASE_SECRET_KEY` | Yes | Server-only Supabase secret key. Never expose it in the client or commit it. |
| `SUPABASE_PUBLISHABLE_KEY` | No | Publishable key for future client-side Supabase use. |
| `JWT_SECRET` | Yes | Private signing secret for session tokens. Use a long, unique random value. |
| `CLIENT_URL` | Yes for browser access | Exact client origin allowed by CORS, e.g. `http://localhost:5173` or your Vercel URL. Do not include a path. |

### Client

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_URL` | No | API base URL including `/api`. Defaults to `http://localhost:5000/api`. |

Never commit `.env` files or real Supabase/JWT secrets. The checked-in `.env.example` files contain placeholders only.

## Deployment

### 1. Supabase

1. Create a Supabase project.
2. Open the SQL editor and run `server/migrations/001_supabase.sql`.
3. Copy the project URL and secret key. Use the publishable key only for browser-side Supabase features.

### 2. Render API

The root `render.yaml` defines the API service. In Render, create a Blueprint from the repository and provide:

- `SUPABASE_URL`: the Supabase project URL
- `SUPABASE_SECRET_KEY`: the server-only secret key
- `CLIENT_URL`: the exact production Vercel origin, such as `https://your-app.vercel.app`
- `JWT_SECRET`: Render generates a value through the Blueprint; keep it private

The service uses `server/` as its root, installs with `npm ci`, and starts with `npm start`. The server binds to Render’s `PORT`, enables proxy-aware rate limiting in production, and requires `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, and `JWT_SECRET`.

### 3. Vercel client

1. Import the repository in Vercel and set the project **Root Directory** to `client`.
2. Use `npm run build` as the build command and `dist` as the output directory.
3. Set `VITE_API_URL` to the Render API URL including `/api`, for example `https://your-api.onrender.com/api`.
4. Deploy the client, then set the Render `CLIENT_URL` to that deployment’s exact origin and redeploy the API.

`client/vercel.json` rewrites SPA routes to the Vite entry point so paths such as `/subjects` and `/profile` work after refresh.

## Security and operations

- Helmet sets standard HTTP security headers.
- Authentication endpoints are rate-limited to 100 requests per IP per 15 minutes.
- CORS only allows the origin configured by `CLIENT_URL`.
- API request bodies are capped at 100 KB; route inputs are validated by their controllers.
- Passwords are hashed with bcrypt. JWTs and credentials must remain private.
- `GET /api/health` is available for service health checks.

## API routes

All routes below are prefixed with `/api`. Routes marked **Protected** require `Authorization: Bearer <token>`.

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | API health status |
| `POST` | `/auth/register` | Public, rate-limited | Create an account and return a 7-day JWT |
| `POST` | `/auth/login` | Public, rate-limited | Authenticate and return a 7-day JWT |
| `GET` | `/auth/me` | Protected | Return the current user profile |
| `GET` | `/dashboard` | Protected | Dashboard greeting, plan, streak, and progress |
| `GET` | `/subjects` | Protected | List subjects and topic counts |
| `POST` | `/subjects` | Protected | Create a subject |
| `PUT` | `/subjects/:id` | Protected | Update a subject |
| `DELETE` | `/subjects/:id` | Protected | Delete a subject and its topics |
| `GET` | `/topics?subject=ID` | Protected | List a subject’s topics |
| `POST` | `/topics` | Protected | Create a topic |
| `POST` | `/topics/bulk` | Protected | Create multiple topics |
| `PATCH` | `/topics/:id/toggle` | Protected | Mark a topic done or not done |
| `PUT` | `/topics/:id` | Protected | Update a topic |
| `DELETE` | `/topics/:id` | Protected | Delete a topic |
| `GET` | `/plan?from=YYYY-MM-DD&to=YYYY-MM-DD` | Protected | Read timetable days (up to 120 days) |
| `POST` | `/plan/recalculate` | Protected | Recalculate the study plan |
| `GET` | `/revision?subject=ID&hours=N` | Protected | Generate a priority-sorted revision list |
| `GET` | `/progress` | Protected | Read completion, streak, weak topics, and activity |
| `PUT` | `/profile` | Protected | Update profile and recalculate the study plan |
| `PUT` | `/profile/password` | Protected | Verify the current password and change it |
| `DELETE` | `/profile` | Protected | Verify the password and delete the account and its study data |
# StudySpirit
