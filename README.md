# TimeTracker

A tiny, fast time tracker that makes it effortless to start, pause, and stop work sessions by category (Work, Learn, Build, Fun or your own). It helps you focus on doing the work while it captures totals and trends automatically — boosting productivity and making time audits painless.

- One‑click start/pause/resume per category
- Optional short description for each session
- Daily/weekly/monthly summaries with a visual dashboard
- Add your own categories at any time

## UI at a glance

<img alt="Tracker view" src="public/screenshots/tracker.svg" width="920"/>

<img alt="Dashboard view" src="public/screenshots/dashboard.svg" width="920"/>

---

## Quick start

Prerequisites:
- Node.js 18+
- Docker & Docker Compose

1) Start the database (MySQL on localhost:3307)
- npm run db:up

2) Install dependencies (at repo root)
- npm install

3) Run the backend server (http://localhost:4000)
- npm run dev:server

4) Run the React app (http://localhost:3000)
- npm start

Tip: A demo user and sample logs are seeded automatically so you can explore the UI right away:
- Username: qasim
- Password: password

Health check: GET http://localhost:4000/health

---

## API Overview
Base path: /api

Auth
- POST /api/auth/signup { username, email, password }
- POST /api/auth/login { identifier, password } // identifier is username or email

Categories
- GET /api/categories (auth required) => global + user-specific
- POST /api/categories { name } (auth required) => creates user-specific category

Timer
- POST /api/timer/start { categoryId, description? } (auth required)
- POST /api/timer/pause (auth required)
- POST /api/timer/resume (auth required)
- POST /api/timer/stop (auth required)

Logs & Summary
- GET /api/logs?from=ISO&to=ISO&categoryId=number (auth required)
- GET /api/summary?period=daily|weekly|monthly (auth required)

Authorization: Send JWT in header: Authorization: Bearer <token>

## Architecture
- backend/src/application: use-case services (AuthService, CategoryService, TimeLogService)
- backend/src/interfaces/entities: TypeORM entities (User, Category, TimeLog)
- backend/src/interfaces/http: Express routes and middleware
- backend/src/infrastructure: DataSource (TypeORM) and DB setup
- backend/src/server.ts: app bootstrapping and seeding default categories (Work, Learn, Build, Fun)

TypeORM is configured with synchronize=true for simplicity; it auto-creates tables on startup.

## Frontend (CRA)
Run the React app:
- npm install
- npm start (http://localhost:3000)

UI features (Atomic Design):
- Atoms: Button, Input, Card, Modal
- Molecules: CategoryButton, AuthForm
- Organisms: TimerPanel, Dashboard
- Pages: AuthPage, TrackerPage

Usage:
- Sign up or log in
- The home displays 4 default categories (Work, Learn, Build, Fun). Click a category to start a timer; clicking again pauses; clicking again resumes; press Stop to stop.
- Add a short description before starting.
- Add a category via the + Category button (modal input)
- Dashboard shows daily/weekly/monthly totals per category

Styling: TailwindCSS is configured (tailwind.config.js, postcss.config.js). You may customize via utility classes.

## Docker
- npm run db:up to start MySQL (3307 -> 3306 in container)
- npm run db:down to stop it

MySQL credentials (default):
- Host: 127.0.0.1
- Port: 3307
- DB: timetracker
- User: timetracker
- Password: timetracker

## Notes
- Passwords are hashed with bcrypt, and JWT is used for authentication (7-day expiry).
- Summary endpoint aggregates total seconds per category for the requested period.
- Timer model supports start/pause/stop for a single active timer per user.

## Demo seed
On server startup, a demo user and sample logs are seeded for quick visualization:
- User: qasim
- Password: password
- Dates: 2025-08-21, 2025-08-22, 2025-08-23
- Categories: Work, Learn, Build, Fun with several short sessions per day

If logs already exist for those dates, the seeder skips creating duplicates.
