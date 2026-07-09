# ChurnGuard AI - Enterprise AI Customer Success Platform

ChurnGuard AI is an enterprise-grade AI-powered Customer Success Platform designed to predict, track, and manage customer churn risk. It transforms standard predictive machine learning pipelines into actionable business workflows.

```text
               [ Supabase PostgreSQL DB ] <--- Realtime Note/Tag Actions
                           ^
                           | (Query Sync)
                           v
[ Browser Client ] <---> [ React / Vite Frontend ] <---> [ FastAPI ML Worker ]
                           |                               |
                           +-- (JWT Auth)                  +-- (XGBoost / SHAP)
```

---

## 1. Core Modules

### 1.1 Executive Dashboard 2.0
*   **Narrative AI Summaries**: Generates high-level business briefings (risk MRR, new subscriber trends) dynamically.
*   **Operational & Financial KPIs**: Computes MRR values, churn forecast metrics, active/lost customer ratios, and average prediction confidence levels.
*   **BI growth grids**: Dual-axis Recharts visualizing historical customer acquisition alongside MoM MRR growth.

### 1.2 Customer 360° Profile
*   **Interactive Gauges**: SVG radial gauges scale and color-code customer health indices ($100 \times (1 - \text{prob})\%$).
*   **Explainable AI (XAI)**: Displays SHAP-style attribution coefficients detailing feature contributions to the client's risk score.
*   **CRM Feed & Notes Log**: Interactive timeline merging system creation events, prediction runs, and success manager notes/tags.

### 1.3 Customer Success Hub & Kanban
*   **CS Pipeline**: Visual board guiding customer outreach:
    $$\text{Prediction} \rightarrow \text{Review} \rightarrow \text{Assign Manager} \rightarrow \text{Contact} \rightarrow \text{Offer} \rightarrow \text{Follow-up} \rightarrow \text{Resolved} \rightarrow \text{Retained}$$
*   **Campaigns Board**: Table tracking active campaign targets, success probability splits, and saved MRR.

### 1.4 Enterprise Reporting Center
*   **Print Workbooks**: Formatted reports (Executive, Customer Health, Revenue Exposure, Campaigns, and AI Operations).
*   **Board Presentation Mode**: Expands slides to full-screen (hiding sidebars) for client demonstrations.
*   **Downloads**: Export templates in standard CSV or Excel-specific format (with UTF-8 BOM).

### 1.5 MLOps Center
*   **Retraining visuals**: Visual stepper showing pre-processing pipeline progress.
*   **CLI logs stdout**: Console terminal printing live log timestamps.
*   **Model Comparison & Drift**: Performance comparison metrics grid (XGBoost vs. Random Forest) and PSI drift curves.

---

## 2. Technology Stack

### Frontend
*   **React 19 & TypeScript**: Core engine.
*   **Vite**: Fast static build manager.
*   **TanStack Router & Query**: Client-side history-routing and server-state caching.
*   **Tailwind CSS & shadcn/ui**: Dark glassmorphic components.
*   **Recharts**: BI visualizations.

### Backend (ML Microservice)
*   **FastAPI & Python**: REST endpoints serving inference and training requests.
*   **Scikit-Learn & XGBoost**: LR, Decision Tree, Random Forest, and Gradient Boosting classifiers.
*   **Joblib**: Model serialization and storage.

### Database & Auth
*   **Supabase PostgreSQL**: Persistent relational schema.
*   **Supabase JWT Auth**: Role-Based Access Control (`admin`, `analyst`).

---

## 3. Project Folder Layout
```text
.
├── backend/                  # Standalone FastAPI service
│   ├── app/
│   │   ├── main.py           # REST API endpoints, CORS configs, JSON logging
│   │   └── ml.py             # ML pipeline training and scoring logic
│   └── Dockerfile            # Backend slim Docker container
├── src/                      # React TypeScript frontend app
│   ├── routes/               # TanStack file-based routes
│   │   ├── auth.tsx          # Auth portal
│   │   ├── _authenticated/   # Protected workspace pages
│   │   │   ├── analytics.tsx # BI Analytics Center
│   │   │   ├── customers.tsx # Customers list + Customer 360 Workspace
│   │   │   ├── ml-center.tsx # MLOps Console
│   │   │   ├── reports.tsx   # Executive Reporting Center
│   │   │   └── retention.tsx # Success Hub & Kanban Board
│   └── components/           # Modular component architecture
│       ├── shared/           # Reusable loaders, errors, and KPI cards
│       ├── customer360/      # SVG gauges, timelines, note managers
│       ├── reports/          # Workbooks and Presentation deck controls
│       └── ml/               # Pipeline steppers and CLI log terminals
├── Dockerfile                # Frontend multi-stage Nginx Dockerfile
├── nginx.conf                # Nginx SPA fallback routing configuration
└── docker-compose.yml        # Multi-container orchestration template
```

---

## 4. API Endpoints Specification

### 4.1 POST `/predict`
Infers churn probability for a given customer profile.
*   **Request Payload**:
    ```json
    {
      "age": 34,
      "gender": "Male",
      "city": "Mumbai",
      "subscription_plan": "Premium",
      "tenure_months": 14,
      "monthly_charges": 120.0,
      "contract_type": "One year",
      "support_tickets": 2,
      "login_frequency": 12,
      "purchase_frequency": 4
    }
    ```
*   **Response Payload**:
    ```json
    {
      "churn_probability": 0.182,
      "risk_level": "low",
      "confidence": 0.88,
      "drivers": ["Age", "Tenure"]
    }
    ```

### 4.2 POST `/train-model`
Retrains the classifier algorithms using an uploaded CSV file.
*   **Headers**: `Authorization: Bearer <API_TOKEN>`
*   **Body**: Form-data containing `file: UploadFile`
*   **Response Payload**:
    ```json
    {
      "status": "success",
      "best_model": "xgboost",
      "f1_score": 0.885
    }
    ```

---

## 5. Quick-Start Docker Commands
To boot the full stack locally:

1.  Copy the environment variables template:
    ```bash
    cp .env.example .env
    ```
2.  Populate `.env` with your Supabase credentials.
3.  Deploy containers:
    ```bash
    docker-compose up --build -d
    ```
4.  Open `http://localhost` to access the portal.

---

## 6. License
Distributed under the MIT License. See [LICENSE](LICENSE) for more information.
