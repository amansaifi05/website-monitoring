# Oracle Cloud Always Free backend deployment

This runs the Go API, monitor scheduler, and notification worker continuously on an Oracle VM. Supabase remains the PostgreSQL database and Vercel remains the frontend host.

## Create the VM

1. Create an Oracle Cloud account, choose a **home region**, and open **Compute → Instances → Create instance**.
2. Use **Ubuntu 24.04** and an **Always Free eligible** shape. `VM.Standard.A1.Flex` with 1 OCPU and 6 GB RAM is sufficient when capacity is available. If A1 capacity is unavailable, use `VM.Standard.E2.1.Micro`.
3. Create or upload an SSH key and save the private key safely.
4. In the VCN security list, add an **ingress** rule: TCP port `8080`, source `0.0.0.0/0`.

Oracle requires a phone number and usually a credit card during account signup. Always Free capacity is only available in the selected home region and can be temporarily unavailable. [Oracle Always Free details](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm)

## Install and run the backend

SSH to the VM as `ubuntu`:

```bash
ssh -i /path/to/private-key ubuntu@YOUR_VM_PUBLIC_IP
sudo apt update
sudo apt install -y git docker.io docker-compose-v2
sudo usermod -aG docker $USER
exit
```

Sign in again, then clone and configure the application:

```bash
git clone https://github.com/amansaifi05/website-monitoring.git
cd website-monitoring/oracle
cp .env.example .env
nano .env
docker compose up -d --build
```

Set the six values in `.env`: `DATABASE_URL`, `JWT_SECRET`, `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD`, `FRONTEND_URL`, and `CORS_ALLOWED_ORIGINS`.

Verify the backend:

```bash
curl http://localhost:8080/health
docker compose logs -f backend
```

From your computer, verify `http://YOUR_VM_PUBLIC_IP:8080/health` returns `{"status":"ok"}`.

## Connect Vercel securely

Vercel pages are HTTPS, so do **not** configure the browser frontend to call the Oracle IP over plain HTTP. Use either:

1. a domain/subdomain pointing to the VM plus an HTTPS reverse proxy (recommended), or
2. a Vercel rewrite that proxies `/api/v1/*` to the Oracle backend.

After the Vercel URL is final, replace `FRONTEND_URL` and `CORS_ALLOWED_ORIGINS` in `oracle/.env`, then run `docker compose up -d` again.
