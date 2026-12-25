# 🛠️ WebSage Local Development Setup Guide

This guide provides step-by-step instructions to set up **WebSage** on a new machine. Follow these instructions in order to configure the database, backend, and frontend components.

---

## 📋 Prerequisites

You will need the following tools installed on your local machine:
1. **Git**: Version control.
2. **Go (Golang)**: SDK version 1.21 or higher (for the backend).
3. **Node.js**: LTS version 18 or higher with `npm` (for the frontend).
4. **PostgreSQL**: Relational database.

---

## 📥 Tool Installation Guide

Select the installation method matching your operating system:

### 1. Git Installation
* **Windows**:
  * Download and run the [Git for Windows Installer](https://git-scm.com/download/win).
  * Alternatively, run in PowerShell:
    ```powershell
    winget install --id Git.Git -e --source winget
    ```
* **macOS**:
  * If Homebrew is installed: `brew install git`
  * Alternatively, install the Xcode Command Line Tools: `xcode-select --install`
* **Linux (Ubuntu/Debian)**:
  ```bash
  sudo apt update
  sudo apt install git -y
  ```

### 2. Go (Golang) Installation
* **Windows**:
  * Download the installer from the [Go Downloads Page](https://go.dev/dl/).
  * Alternatively, run in PowerShell:
    ```powershell
    winget install --id GoLang.Go -e --source winget
    ```
* **macOS**:
  * If Homebrew is installed: `brew install go`
* **Linux (Ubuntu/Debian)**:
  * Install via tarball or snap:
    ```bash
    sudo snap install go --classic
    ```

### 3. Node.js & npm Installation
* **Windows**:
  * Download the Node.js installer from the [Node.js Downloads Page](https://nodejs.org/).
  * Alternatively, run in PowerShell:
    ```powershell
    winget install --id OpenJS.NodeJS.LTS -e --source winget
    ```
* **macOS**:
  * If Homebrew is installed: `brew install node`
* **Linux (Ubuntu/Debian)**:
  ```bash
  curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
  sudo apt install -y nodejs
  ```

### 4. PostgreSQL Installation
* **Windows**:
  * Download and run the installer from the [PostgreSQL Windows Download Page](https://www.postgresql.org/download/windows/). During installation, set a master password (e.g. `password` or `pradeep`) and keep the port as `5432`.
* **macOS**:
  * If Homebrew is installed: 
    ```bash
    brew install postgresql@15
    brew services start postgresql@15
    ```
* **Linux (Ubuntu/Debian)**:
  ```bash
  sudo apt update
  sudo apt install postgresql postgresql-contrib -y
  sudo systemctl start postgresql
  sudo systemctl enable postgresql
  ```

---

## 🗄️ Database Initialization

WebSage uses PostgreSQL. The backend automatically creates tables and runs schema migrations when it starts. For the included Docker setup, the database is named `websage` and is created automatically.

### Step 1: Log into PostgreSQL
Open your command prompt or terminal and connect to your local PostgreSQL instance:
* **Windows (Command Prompt / PowerShell)**:
  ```cmd
  psql -U postgres
  ```
  *(Enter the password you chose during installation when prompted.)*

* **macOS / Linux**:
  ```bash
  sudo -u postgres psql
  ```

### Step 2: Create the Database
Inside the `psql` console, run the following SQL command:
```sql
CREATE DATABASE "Websage";
```
Exit the console:
```sql
\q
```

---

## ⚙️ Environment Variables Configuration

Both backend and frontend can be customized using environment variables.

### 1. Backend Config
Navigate to the `backend` folder and configure `backend/.env`. The local clone already has an ignored configuration file; a tracked `backend/.env.example` is available for future clean clones.

* **Database Connection String Format**:
  `postgres://<username>:<password>@localhost:5432/Websage?sslmode=disable`

The following settings are required and deliberately have no insecure defaults:
- **Database URL**: `DATABASE_URL=postgres://<username>:<password>@localhost:5432/<database>?sslmode=disable`
- **JWT Secret**: `JWT_SECRET` with at least 32 characters
- **Project owner**: `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD`

At each backend startup, the configured owner is activated as `SUPER_ADMIN` and every other super-admin is disabled. The password is stored as a bcrypt hash in PostgreSQL, never as plaintext.

### 2. Frontend Config
Navigate to the `frontend` folder. Make sure a `.env` file exists with the following configuration:
```env
VITE_API_URL=http://localhost:8080/api/v1
VITE_ENABLE_ANALYTICS=false
VITE_ENABLE_SSO=false
```

---

## 🚀 Running the Project Locally

Open two terminal windows to run the backend and frontend concurrently.

### Terminal 1: Run Go Backend
Navigate to the `backend` directory, download dependencies, and start the server:
```bash
cd backend
go mod download
go run main.go
```
The Go server will start, automatically run migrations, and listen on **`http://localhost:8080`**.

### Terminal 2: Run React Frontend
Navigate to the `frontend` directory, install node modules, and start the development server:
```bash
cd frontend
npm install
npm run dev
```
The client dashboard will start and listen on **`http://127.0.0.1:3000`** (or another port if 3000 is occupied).

---

## 🧪 Running Verification Tests

To verify that the setup is correct, run the backend unit tests:
```bash
cd backend
go test -v ./...
```
To run frontend tests (if Playwright is configured):
```bash
cd frontend
npx playwright test
```
