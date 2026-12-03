# SplitWiseX — Full-Stack Expense Sharing & Settlement Platform

SplitWiseX is a production-minded, full-stack group expense sharing and settlement web application built with **React 19, TypeScript, Tailwind CSS v4, Node.js, Express 5, PostgreSQL, and Prisma ORM**.

Designed for financial accuracy and real-world security, all monetary math runs in **integer paise** (`1 INR = 100 paise`) on the backend inside ACID database transactions, preventing floating-point rounding drift and client-side tampering.

---

## Key Features

- **Real Authentication & Session Security**:
  - Registration and login with unique email and username (`@handle`).
  - `bcryptjs` password hashing and JWT sessions transmitted exclusively via **HttpOnly, SameSite** cookies (zero `localStorage` tokens).
  - Rate-limited authentication & password-change endpoints (`express-rate-limit`), Helmet HTTP headers, and strict CORS.
- **Group Management & Registered Member Search**:
  - Case-insensitive search across registered PostgreSQL users (`fullName`, `username`, `email`).
  - Transactional group creation assigning the creator as `ADMIN` and adding members without duplicates (`@@unique([groupId, userId])`).
  - Group Settings for editing details, adding members, removing settled members (blocked if balance ≠ ₹0.00), and safe deletion.
- **Expense Splitting Engine (Equal, Unequal, Percentage)**:
  - Server-side authoritative validation (`computeValidatedSplits`) using integer paise and scaled basis points (`100.00% = 10000 bps`).
  - Deterministic **Largest Remainder (Hamilton) allocation** ensures indivisible amounts (e.g., `₹100.00 ÷ 3`) sum to the exact total without losing a paisa.
  - Full create, inspect breakdown, edit, and delete support with role/payer authorization.
- **Debt Simplification & Settlements**:
  - Greedy bilateral netting algorithm (`simplifyGroupDebts`) minimizes the number of transfers required to settle a group (`Who owes whom`).
  - 3-step `SettleUpModal` (`form → confirm → success`) supporting **UPI**, **Bank Transfer**, **Cash**, and **Card**.
  - Backend debt-cap guard prevents settling more than a member's valid outstanding balance.
- **Activity Audit Feed & Personal Preferences**:
  - Real-time chronological feed generated from backend events (`GROUP_CREATED`, `MEMBER_ADDED`, `EXPENSE_ADDED`, `SETTLEMENT_COMPLETED`), grouped into `Today`, `Yesterday`, and `Earlier` calendar buckets with click-through group navigation.
  - Profile editing, `bcrypt` password management, personal expense ledger, and persisted display/notification/currency preferences (`₹`, `$`, `€`, `£`).

---

## System Architecture

```text
Browser (React 19 + TypeScript + React Router + Tailwind v4)
   │
   │  /api/* (Vite Dev Proxy -> localhost:5000, HttpOnly cookies)
   ▼
Express 5 REST API (Helmet, CORS, Rate Limiter, Zod Validation, Error Handler)
   │
   │  Prisma Client (Singleton Connection Pool + Interactive ACID Transactions)
   ▼
PostgreSQL Database (8 Normalized Tables, Integer Paise Precision)
```

### Folder Structure

```text
SplitWiseX/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma        # Relational PostgreSQL schema
│   │   └── seed.js              # Indian demo personas seeder
│   └── src/
│       ├── config/db.js         # Singleton Prisma Client
│       ├── controllers/         # auth, user, group, expense, settlement, activity
│       ├── middleware/          # auth (JWT cookie), errorHandler (Zod/Prisma), rateLimit
│       ├── routes/              # Modular Express routers
│       ├── services/            # balance.service.js, expenseSplit.service.js + unit tests
│       ├── utils/               # token.js, userSelect.js
│       ├── validators/          # Zod input validation schemas
│       ├── app.js               # Express app configuration
│       └── server.js            # HTTP server bootstrap
└── frontend/
    ├── vite.config.ts           # Vite + Tailwind v4 + /api proxy
    └── src/
        ├── api/                 # Typed fetch clients (auth, users, groups, expenses, settlements, activity)
        ├── components/          # layout (AppShell), auth (AuthScreen), modals, ui
        ├── context/             # AuthContext (session restoration + global user state)
        ├── pages/               # HomePage, GroupsPage, GroupDetailsPage, ActivityPage, ProfilePage
        ├── types/               # Shared TypeScript interfaces
        └── utils/               # format.ts (en-IN INR), splits.ts + splits.test.ts
```

---

## Prerequisites

- **Node.js** v20+ (tested on Node v26.13.1)
- **PostgreSQL** v14+ running locally or hosted (Neon / Supabase / Railway)

---

## Environment Variables (`backend/.env`)

Copy `backend/.env.example` to `backend/.env` and configure your values:

| Variable | Description | Example |
| :--- | :--- | :--- |
| `PORT` | Express API port | `5000` |
| `NODE_ENV` | Runtime environment (`development` or `production`) | `development` |
| `CLIENT_URL` | Allowed frontend origin for CORS | `http://localhost:5173` |
| `DATABASE_URL` | PostgreSQL connection URI (percent-encode special chars like `@` as `%40`) | `postgresql://postgres:password@localhost:5432/splitwisex?schema=public` |
| `JWT_ACCESS_SECRET` | Secret key for signing JWT auth cookies (required in production) | `your_long_random_secret` |
| `ACCESS_TOKEN_EXPIRY` | JWT lifetime | `7d` |

*(No `.env` is required for `frontend/` in local development because `vite.config.ts` proxies `/api` directly to `http://localhost:5000`.)*

---

## Installation & Database Setup

### 1. Install Dependencies
```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Configure PostgreSQL & Push Prisma Schema
```bash
cd backend
npx prisma db push
npx prisma generate
```

### 3. Seed Demo Personas (Optional, Recommended for Demo)
```bash
cd backend
node prisma/seed.js
```
This creates 4 Indian demo users (all with password `Password@123`):
- **Arjun Mehta** (`@arjun` / `arjun@splitwisex.dev`)
- **Maya Lin** (`@maya` / `maya@splitwisex.dev`)
- **Rahul Sharma** (`@rahul` / `rahul@splitwisex.dev`)
- **Priya Nair** (`@priya` / `priya@splitwisex.dev`)

### 4. Run Both Servers
Open two terminals:
```bash
# Terminal 1 — Backend API (http://localhost:5000)
cd backend
npm run dev

# Terminal 2 — Frontend App (http://localhost:5173)
cd frontend
npm run dev
```

---

## Running Tests & Quality Checks

```bash
# Backend unit tests (integer-paise splits, balance & debt simplification)
cd backend
npm test

# Frontend unit tests, TypeScript check, ESLint, and production build
cd frontend
npm test
npm run typecheck
npm run lint
npm run build
```

---

## REST API Reference

All responses follow a consistent envelope: `{ success: true, data: ... }` or `{ success: false, error: { code, message, details } }`.

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Server uptime & PostgreSQL connectivity check |
| `POST` | `/api/auth/register` | Public | Register user, hash password, set HttpOnly cookie |
| `POST` | `/api/auth/login` | Public | Authenticate by email or username, set HttpOnly cookie |
| `POST` | `/api/auth/logout` | Public | Clear authentication cookie |
| `GET` | `/api/auth/me` | Protected | Return current authenticated user & preferences |
| `GET` | `/api/users/search?q=` | Protected | Search registered users by name, username, or email |
| `GET` | `/api/users/expenses` | Protected | Personal expense history & cumulative totals |
| `PATCH` | `/api/users/profile` | Protected | Update full name, email, and phone |
| `PATCH` | `/api/users/preferences` | Protected | Persist currency, contrast, density, and notification settings |
| `PATCH` | `/api/users/password` | Protected | Change password after verifying current `bcrypt` hash |
| `GET` | `/api/groups` | Protected | List user's groups with backend-calculated summary & net balances |
| `POST` | `/api/groups` | Protected | Create group with registered members (`ADMIN` + `MEMBER`) |
| `GET` | `/api/groups/:id` | Member | Group overview, member balances, `simplifiedDebts`, expenses, settlements |
| `PATCH` | `/api/groups/:id` | Admin | Update group name and description |
| `DELETE` | `/api/groups/:id` | Admin | Delete group and cascade ledger records |
| `POST` | `/api/groups/:id/members` | Admin | Add registered users to group |
| `DELETE` | `/api/groups/:id/members/:userId` | Admin/Self | Remove settled member (`netBalancePaise === 0`) |
| `POST` | `/api/groups/:id/expenses` | Member | Create expense with server-validated splits |
| `PATCH` | `/api/groups/:id/expenses/:expenseId` | Admin/Payer | Edit expense and recompute splits atomically |
| `DELETE` | `/api/groups/:id/expenses/:expenseId` | Admin/Payer | Delete expense and recalculate balances |
| `GET` | `/api/groups/:id/settlements` | Member | List group settlement history |
| `POST` | `/api/groups/:id/settlements` | Member | Record settlement (enforces debt cap) |
| `DELETE` | `/api/groups/:id/settlements/:settlementId` | Admin/Party | Remove settlement entry |
| `GET` | `/api/activity` | Protected | Chronological audit feed (`?filter=all\|expenses\|settlements\|groups&groupId=`) |

---

## Known Limitations (Intentional MVP Boundaries)

1. **No External Payment Gateway**: "Settle Up" records completed settlements (UPI, Bank Transfer, Cash, Card) in the ledger for balance tracking; it does not initiate real money transfers.
2. **No SMTP Email Provider**: Password reset via email links is intentionally not mocked; authenticated users change passwords securely in `/settings` after verifying their current password.
3. **Registered Users Only**: Only existing registered SplitWiseX accounts can be added to groups (no phone contact-book sync or invite-by-unregistered-email in MVP).
