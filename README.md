# 🌐 WebSage

WebSage is a lightweight, high-performance, self-hosted website monitoring dashboard. It tracks website uptime, response times, SSL certificates, and WHOIS domain expirations, using a multi-node consensus mechanism to eliminate false-alarm alerts.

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

#### 1. Database Setup
Ensure PostgreSQL is running and create a database named `Websage`. Configure your connection string in the environment variables (e.g. `DATABASE_URL`).

#### 2. Run Go Backend
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Set up environment variables (optional, defaults will apply):
   ```bash
   # Windows PowerShell
   $env:PORT="8080"
   $env:DATABASE_URL="postgres://postgres:password@localhost:5432/Websage?sslmode=disable"
   $env:JWT_SECRET="your-secure-secret-key"
   ```
3. Build and run the server:
   ```bash
   go run .
   ```
   The backend API will start on **`http://localhost:8080`**.

#### 3. Run React Frontend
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
