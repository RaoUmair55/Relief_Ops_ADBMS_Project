# ReliefOps — Disaster Relief & Resource Coordination System

> **ADBMS Project** | PostgreSQL 18 · Node.js/Express · React + Vite + Tailwind CSS

A full-stack disaster coordination platform demonstrating every core ADBMS topic through a real operational scenario.

---

## Quick Start (3 steps)

### Step 1 — Set Your Database Password

Open `backend/.env` and replace `your_password_here` with your PostgreSQL password:
```
DB_PASSWORD=your_actual_password
```
> If you don't remember your password, open pgAdmin → right-click `postgres` user → Change Password.

### Step 2 — Set Up the Database

Open PowerShell in `d:\ADBMS Project\` and run:
```powershell
.\setup_db.ps1
```
This creates the `reliefops` database and loads schema + functions + seed data automatically.

### Step 3 — Start Backend & Frontend

**Terminal 1 (Backend):**
```powershell
cd "d:\ADBMS Project\backend"
npm run dev
# → Running at http://localhost:5000
```

**Terminal 2 (Frontend):**
```powershell
cd "d:\ADBMS Project\frontend"
npm run dev
# → Running at http://localhost:5173
```

Open **http://localhost:5173** in your browser.

---

## Project Structure

```
ADBMS Project/
├── database/
│   ├── schema.sql        ← Tables, ENUMS, indexes (B-tree + GIN)
│   ├── functions.sql     ← Stored procedures, triggers, views, window functions
│   └── seed.sql          ← Realistic disaster/camp/resource data
├── backend/
│   ├── server.js         ← Express entry point
│   ├── db.js             ← PostgreSQL connection pool
│   ├── .env              ← ⚠ Set DB_PASSWORD here
│   └── routes/
│       ├── dashboard.js
│       ├── disasters.js
│       ├── camps.js
│       ├── resources.js
│       ├── rescueTeams.js
│       ├── vehicles.js
│       ├── distributions.js
│       ├── auditLog.js
│       └── demo.js       ← Deadlock + window + JSONB demos
└── frontend/
    └── src/
        ├── pages/        ← 9 pages
        └── components/   ← Sidebar, StatCard, UI helpers
```

---

## ADBMS Topics Covered

| # | Topic | Where to See It |
|---|---|---|
| 1 | **JSONB / NoSQL** | Disasters page → expand any disaster → metadata viewer |
| 2 | **Stored Procedures** | Vehicles page → Dispatch button calls `dispatch_vehicle()` |
| 3 | **ACID Transactions** | Distributions page → submit form, see COMMIT / ROLLBACK |
| 4 | **Triggers** | Audit Log page → entries written by `trg_distribution_after_insert` |
| 5 | **Views** | Backend uses `disaster_status_view`, `camp_resource_summary`, etc. |
| 6 | **Window Functions** | Concurrency Demo → Window Functions tab (RANK, SUM OVER PARTITION BY) |
| 7 | **Deadlock / Concurrency** | Concurrency Demo → "Trigger Deadlock" → see ERROR 40P01 |
| 8 | **Indexes** | schema.sql → B-tree on FKs + GIN on JSONB columns |
| 9 | **Constraints** | schema.sql → CHECK, NOT NULL, UNIQUE, FK CASCADE |
| 10 | **Normalization** | `inventory` table = junction (3NF) with Composite PK |

---

## Viva Demo Sequence

1. **Dashboard** — open to show live stats, active disasters, activity feed
2. **Disasters** → click any disaster → show JSONB metadata in terminal view
3. **Distributions** → submit a distribution → show COMMITTED result + running total
4. **Audit Log** → show trigger-written entries with old/new JSONB
5. **Concurrency Demo** → click "Trigger Deadlock" → show `ERROR 40P01`
6. **Concurrency Demo** → click "Run Query" (Window Functions) → show RANK() output
7. **Vehicles** → dispatch a vehicle → explain stored procedure call

---

## Team

| Role | Responsibility |
|---|---|
| DB Engineer | schema.sql, functions.sql, seed.sql |
| Backend Dev | Express API, route handlers |
| Frontend Dev | React pages, Tailwind UI |
| Integration | Full-stack testing, viva demo prep |
