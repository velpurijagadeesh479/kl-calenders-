# KL University Academic Calendar Management System

A complete full-stack web application for **KL University Academic Calendars (A.Y. 2026–27)** built with **React + Vite + Tailwind CSS**, **Java 21 Spring Boot**, **PostgreSQL**, **Apache PDFBox**, and **automatic GitHub synchronization**.

## Repository Structure

```text
kl-calenders-/
├── frontend/                   # React + Vite + Tailwind CSS student portal & admin dashboard
├── backend/                    # Spring Boot REST API (JWT, PDFBox, JPA, GitHub Sync)
│   └── src/main/resources/
│       └── schema.sql          # PostgreSQL database schema
├── calendar-data/              # Official extracted JSON calendars (source of truth)
│   ├── btech/
│   │   ├── first-year/         # Y26 I-B.Tech Trimester
│   │   ├── second-year/
│   │   │   ├── btech/          # Regular (Y25) & Lateral Entry
│   │   │   └── try-semester/   # Y25 B.Tech Trimester (T4–T6 + Summer)
│   │   └── third-year/         # III & IV Year Regular
│   └── mtech/
│       ├── first-year/         # Y26 I-M.Tech Trimester
│       └── second-year/        # M.Tech II Year Regular
├── .github/workflows/          # GitHub Actions CI for JSON validation & builds
└── .env.example                # Environment variable template
```

## Running Locally on Windows

### 1. Frontend (React + Vite)
```powershell
cd "d:\kl calendar\frontend"
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

### 2. Backend (Spring Boot)
```powershell
cd "d:\kl calendar\backend"
mvn spring-boot:run
```
By default, the backend runs on `http://localhost:8080` using an in-memory PostgreSQL-compatible H2 database and automatically seeds all calendars from `../calendar-data/`.

Default local admin credentials (override via env vars in production):
- Username: `admin`
- Password: `KluAdmin@2026`

### 3. Production PostgreSQL & GitHub Sync
Copy `.env.example` values into your hosting environment (Render / Railway / etc.) and run `backend/src/main/resources/schema.sql` on your PostgreSQL database.

Set `GITHUB_SYNC_ENABLED=true` and `GITHUB_TOKEN=<PAT>` in backend environment variables to automatically push approved/published calendar updates to `https://github.com/velpurijagadeesh479/kl-calenders-.git`.
