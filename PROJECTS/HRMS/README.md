# PulseHR — Full-Stack HRMS (MERN)

A complete Human Resource Management System built with **React 19 + Vite**, **Node.js + Express 5**, and **MongoDB (Mongoose)** in `D:\FSD-WORKSHOP\PROJECTS\HRMS`.

## Modules

- **Authentication & RBAC** — JWT login/register, profile editing, password change, roles (`admin`, `hr`, `employee`)
- **Dashboard** — Live KPI cards, 7-day attendance bar chart, department distribution donut chart, recent leave requests, announcements, quick check-in/out banner
- **Employees** — Full CRUD, search, department/status filters, auto-generated employee codes (`EMP-1001+`), detail view modal, leave balance overview
- **Departments** — Full CRUD, head of department, headcount aggregation, annual budget, delete guard when employees exist
- **Attendance** — Daily employee check-in / check-out (late & half-day calculation), HR/Admin manual attendance entry, date/month/status/employee filters, summary stats
- **Leave Management** — Apply for leave (`Annual`, `Sick`, `Casual`, `Unpaid`), overlap check, balance validation & auto-deduction on approval, refund if changed from Approved, cancel pending
- **Payroll** — One-click monthly payroll generation (with unpaid leave deduction), mark Paid/Pending, delete, printable official salary payslip
- **Announcements** — Post, edit, pin, and delete company notices by category

## Demo Accounts (Seeded)

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@hrms.local` | `Admin@123` |
| HR Manager | `hr@hrms.local` | `Hr@12345` |
| Employee | `employee@hrms.local` | `Emp@1234` |

## Project Structure

```text
HRMS/
├── .vscode/          # Tasks, launch config, recommended extensions
├── client/           # React 19 + Vite frontend (port 5173)
├── server/           # Express 5 + Mongoose backend (port 5000)
├── API_TESTS.http    # Ready-to-run Thunder Client / REST Client requests
└── README.md
```

## How to Run (Two Terminals)

### Terminal 1 — Backend API (`http://localhost:5000`)
```bash
cd D:\FSD-WORKSHOP\PROJECTS\HRMS\server
npm install
npm run seed   # Only needed once to load demo data
npm run dev
```

### Terminal 2 — Frontend UI (`http://localhost:5173`)
```bash
cd D:\FSD-WORKSHOP\PROJECTS\HRMS\client
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

## Run Directly from VS Code

1. Open `D:\FSD-WORKSHOP\PROJECTS\HRMS` in VS Code.
2. Press `Ctrl+Shift+P` → **Tasks: Run Task** → **Start Both (Backend + Frontend)**.
3. To inspect MongoDB directly in VS Code, install the recommended **MongoDB for VS Code** extension (`mongodb.mongodb-vscode`) and connect with your `MONGO_URI` from `server/.env` (database: `hrms`).

## Verify Everything Works

- Backend health check: `http://localhost:5000/api/health` (should show `"database": "connected"` and `"dbName": "hrms"`).
- Production frontend build:
  ```bash
  cd D:\FSD-WORKSHOP\PROJECTS\HRMS\client
  npm run build
  ```
- API requests: open `API_TESTS.http` with Thunder Client / REST Client.

## Environment Variables (`server/.env`)

See `server/.env.example`:
- `PORT=5000`
- `MONGO_URI=<your MongoDB Atlas URI pointing to /hrms>`
- `JWT_SECRET=<random secret>`
- `JWT_EXPIRES_IN=7d`
- `CLIENT_URL=http://localhost:5173`
