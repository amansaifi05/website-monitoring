# 🌐 Website Monitoring

Website Monitoring is a lightweight, high-performance, self-hosted website monitoring dashboard. It tracks website uptime, response times, SSL certificates, and WHOIS domain expirations, using a multi-node consensus mechanism to eliminate false-alarm alerts.

---

## 🚀 Key Features

* **Multi-Node Consensus (Smart Checking)**:
  * Automatically evaluates website health from a user's selected primary region first.
  * If the primary region check fails, background validation checks are run from backup regions concurrently.
  * If a backup node succeeds, the monitor is marked **`UP`** but badged as **`REGIONAL OUTAGE / DEGRADED`** (preventing false downtime pager alarms).
* **SSL Certificate Monitoring**: Tracks handshake status, issuer details, TLS versions, and sends alerts before certificates expire.
* **WHOIS Domain Expiration Tracker**: Monitors registry expiration dates and flags expiring domains.
* **Incident Alert Notifications**: Pre-configured SMTP email templates send downtime and recovery logs to registered recipients.
* **OWASP Security Hardened**:
  * Passwords hashed using `bcrypt` (cost 12).
  * Dynamic JWT signing key injection via environment variables.
  * CORS Origin verification to prevent host header and password reset link poisoning.
  * Fully parameterized queries (100% SQL Injection safe).

---

## 🛠️ Technology Stack

* **Backend**: Go (Golang), Gin Web Framework, `pgx` (PostgreSQL client).
* **Database**: PostgreSQL (with migration runner).
* **Frontend**: React, TypeScript, Vite, Tailwind CSS / Vanilla CSS, Lucide Icons.

---

## 📦 Getting Started

For a comprehensive, step-by-step local setup guide covering tool installations (Git, Go, Node.js, PostgreSQL) and database configuration for Windows, macOS, and Linux, please refer to the:

👉 **[Detailed Setup Guide (SETUP.md)](SETUP.md)**

---

### Quick Start

#### 1. Clone and configure

```bash
git clone https://github.com/amansaifi05/website-monitoring.git
cd website-monitoring
```

The repository includes environment templates for local development. Copy them before starting:

For a fresh copy, use the tracked templates:

```powershell
Copy-Item .env.example .env
Copy-Item backend/.env.example backend/.env
```

#### Default login

After starting the app, every user can sign in with:

```text
Username: admin
Password: admin
```

This is a shared demo super-admin account. It has full access, so change `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` in `.env` and `backend/.env` before making the project public.

#### 2. Start the full stack with Docker

```powershell
docker compose up --build
```

This creates the local PostgreSQL database on port `5435`, runs migrations, creates your owner account, then serves the app at `http://localhost:3000`.

#### 3. Run Go Backend manually (alternative)
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Start only the database with `docker compose up -d db`, then build and run the server:
   ```bash
   go run .
   ```
   The backend API will start on **`http://localhost:8080`**.

#### 4. Run React Frontend manually
1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
   The frontend client will start on **`http://127.0.0.1:3000`**.

---

## 🧪 Running Tests
Verify both healthy and degraded checking logic by executing the backend unit test suite:
```bash
cd backend
go test -v ./internal/service/...
```
