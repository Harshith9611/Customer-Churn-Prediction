# ChurnGuard AI - Production Deployment & Docker Operations Guide

This guide details the procedure to deploy the ChurnGuard AI platform using Docker and Docker Compose.

---

## 1. Prerequisites
Ensure the deployment target has the following engines installed:
*   **Docker Engine** (v20.10+)
*   **Docker Compose** (v2.0+)

---

## 2. Environment Variables Configuration
The containers read configuration states from a unified `.env` file in the project root.

1.  Copy the environment variables template:
    ```bash
    cp .env.example .env
    ```
2.  Open `.env` and fill out your Supabase URLs and secure tokens:
    *   `VITE_SUPABASE_URL`: Your Supabase API endpoint (HTTPS).
    *   `VITE_SUPABASE_ANON_KEY`: Your Supabase client anonymous API key.
    *   `API_TOKEN`: A secure bearer token used by the frontend to authenticate retraining operations on the FastAPI container.
    *   `CORS_ALLOWED_ORIGINS`: Commas-separated list of allowed URLs (defaulting to the local loopback and standard HTTP ports).

---

## 3. Deployment commands

### 3.1 Start Services
To build and run all containers in the background (detached mode):
```bash
docker-compose up --build -d
```
This command:
1.  Compiles React assets via a multi-stage Node build and serves them via Nginx on port `80`.
2.  Installs ML dependencies (XGBoost, scikit-learn) and runs the FastAPI backend via Uvicorn on port `8000`.
3.  Mounts a persistent named volume `backend_models` to preserve trained joblib models across restarts.

### 3.2 Stopping Services
To stop and remove all platform containers:
```bash
docker-compose down
```

### 3.3 Inspecting Logs
To inspect real-time logs from the ML service or web servers:
```bash
docker-compose logs -f
```

---

## 4. Verification Check
After running the containers, verify operational health via these endpoints:
1.  **React Web App**: Open `http://localhost` in your browser. Verify you are redirected to the Auth layout.
2.  **FastAPI Health Check**: Query `http://localhost:8000/health`. Verify that it returns `{"status": "ok", "model_loaded": false}` (or true if model.joblib is already present).
