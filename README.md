# Aashray Care Home Management System

A handoff-ready administration portal for donors, donations, inventory, visitors,
children, medical records, events, reminders, reports, and user management.

## Stack

- Frontend: React 19, TypeScript, Vite, Tailwind CSS
- Backend: Node.js, Express, TypeScript, Prisma
- Database: PostgreSQL
- Authentication: JWT with Admin and Staff roles
- Reminder notifications: SMTP email

## Project Structure

```text
backend/    Express API, Prisma schema, scheduler, and notification services
frontend/   React dashboard
```

## Requirements

- Node.js 20 or newer
- PostgreSQL
- Gmail app password or another SMTP account

## Backend Setup

```powershell
cd backend
Copy-Item .env.example .env
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

The existing `backend/.env` contains the active local configuration. Keep it
private and do not commit it. Required values:

```dotenv
DATABASE_URL=
JWT_SECRET=
SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASS=
```

The API runs at `http://localhost:5000` by default. Check
`http://localhost:5000/health` after startup.

## Frontend Setup

```powershell
cd frontend
Copy-Item .env.example .env.development
npm install
npm run dev
```

The dashboard normally runs at `http://localhost:5173`.

## Production Build

```powershell
cd backend
npm run build

cd ..\frontend
npm run build
```

Start the compiled API with:

```powershell
cd backend
npm start
```

Serve `frontend/dist` with the chosen web server and set `VITE_API_URL` before
building the frontend.

## Reminder Delivery

The backend scheduler checks due reminders every minute. Reminder delivery uses
the SMTP account configured in `backend/.env`.

Each delivery attempt is recorded in `NotificationLog` with a Sent or Failed
status. User notification preferences in Settings can disable individual
channels.

## Initial Accounts

The seed command creates:

- Admin: `admin` / `admin123`
- Staff: `staff` / `staff123`

Change these passwords immediately after deployment.

## Handoff Checklist

1. Set a production database URL and run `npx prisma db push`.
2. Replace `JWT_SECRET` with a long random production secret.
3. Change both seeded account passwords.
4. Configure CORS and HTTPS for the deployment domain.
5. Back up PostgreSQL regularly.


## Collaborators

- [kaavyag07](https://github.com/kaavyag07)
