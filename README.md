# Lab Portal

Private web app for managing test-lab streaming devices. React frontend + Express API + Postgres.

## Features
- Device inventory with status/location
- Single-user basic auth
- Postgres storage

## Local dev

### Database
```bash
# In a separate terminal
 docker run --name lab-portal-db -e POSTGRES_USER=labportal -e POSTGRES_PASSWORD=labportal -e POSTGRES_DB=labportal -p 5432:5432 -d postgres:16-alpine
```

### Server
```bash
cd server
cp .env.example .env
npm install
npm run dev
```

### Web (optional, for frontend-only dev)
```bash
cd web
cp .env.example .env
npm install
npm run dev
```

The root `npm run dev` command starts both the API and the web app together.
While it's running, press `R` in that terminal to restart both processes.

Open `http://localhost:5173` and log in with the credentials in `server/.env`.

## Deploy (OSC single Web Runner)

Build and run a single container (API + React static build) using the server Dockerfile.
Set these environment variables in OSC:
- `BASIC_USER`, `BASIC_PASS`
- `DATABASE_URL`
- `PORT` (if required by the platform)

Build arg:
- `VITE_API_BASE` should be empty or your external base URL. For same-origin API, set it to empty.

Example `DATABASE_URL`:
```
postgres://labportal:labportal@<pg-host>:5432/labportal
```

## Docker Compose (local)
```bash
docker compose up --build
```

## Database
The schema is applied at startup from `server/schema.sql`.
