# ChurnGuard AI — FastAPI ML Service

This is a **standalone Python service** that hosts the real machine-learning
pipeline (Scikit-Learn, Pandas, NumPy, XGBoost, Joblib). The Lovable React
frontend can call its `/predict` and `/train-model` endpoints in place of the
built-in rules-based scorer.

> The Lovable frontend is fully functional **without** this service — it ships
> with a rules-based churn scorer. Deploy this when you want a trained ML model.

## Endpoints

| Method | Path | Description |
| ------ | ---- | ----------- |
| GET    | `/health` | Liveness probe |
| POST   | `/train-model` | Train Logistic Regression, Decision Tree, Random Forest, XGBoost. Returns metrics, picks best by F1, persists `model.joblib`. |
| POST   | `/predict` | Score a single customer. Returns `churn_probability`, `risk_level`, `confidence`. |
| GET    | `/feature-importance` | Top features from the trained model. |

## Local dev

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

## Docker

```bash
docker build -t churnguard-ml .
docker run -p 8000:8000 -e API_TOKEN=changeme churnguard-ml
```

## Deploy

Works on Render, Railway, Fly.io, or any container host. Set:

- `API_TOKEN` — shared secret the frontend will pass as `Authorization: Bearer <token>`
- `MODEL_PATH` (optional) — defaults to `./models/model.joblib`

## Connecting to the frontend

Once deployed, add the URL and token in the Lovable project secrets and update
the `src/lib/recommendations.functions.ts` (or a new `src/lib/ml.functions.ts`)
to `fetch()` your `/predict` endpoint instead of the local `predictChurn`
helper.

## Training data format

CSV with columns matching the `customers` table:
`customer_code, name, age, gender, city, subscription_plan, monthly_charges,
contract_type, tenure_months, login_frequency, purchase_frequency,
support_tickets, last_activity_date, churned` (`churned` = 0/1 label).
