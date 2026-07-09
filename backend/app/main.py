"""ChurnGuard AI FastAPI service.

Hosts /train-model, /predict, /feature-importance, /health.
Mockable: returns sensible defaults when no model is trained yet.
"""
import os
from pathlib import Path
from typing import Optional, List, Dict, Any

import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from .ml import train_all_models, score_customer, top_features

import logging
from fastapi.responses import JSONResponse

MODEL_PATH = Path(os.getenv("MODEL_PATH", "./models/model.joblib"))
MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
API_TOKEN = os.getenv("API_TOKEN", "")

# Structured Logging Config
logging.basicConfig(
    level=logging.INFO,
    format='{"timestamp": "%(asctime)s", "level": "%(levelname)s", "message": "%(message)s"}'
)

# CORS configuration
CORS_STR = os.getenv("CORS_ALLOWED_ORIGINS", "")
if CORS_STR:
    CORS_ORIGINS = [origin.strip() for origin in CORS_STR.split(",") if origin.strip()]
else:
    CORS_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",

    "http://localhost:5173",
    "http://127.0.0.1:5173",

    "http://localhost:8080",
    "http://127.0.0.1:8080",

    "http://localhost:8081",
    "http://127.0.0.1:8081",
    ]

app = FastAPI(title="ChurnGuard AI ML Service", version="1.0.0")

# If wildcard is in origins, credentials must be disabled to prevent FastAPI launch crashes
allow_creds = True
if "*" in CORS_ORIGINS:
    allow_creds = False

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=allow_creds,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    logging.error(f"Internal Pipeline Crash: {str(exc)}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal ML server execution exception. Details logged on deployment nodes."}
    )



def require_auth(authorization: Optional[str] = Header(None)) -> None:
    if not API_TOKEN:
        return
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401, "Missing bearer token")
    if authorization.removeprefix("Bearer ").strip() != API_TOKEN:
        raise HTTPException(401, "Invalid token")


class CustomerIn(BaseModel):
    age: Optional[int] = None
    gender: Optional[str] = None
    city: Optional[str] = None
    subscription_plan: Optional[str] = None

    tenure_months: int = 0
    monthly_charges: float = 0
    contract_type: Optional[str] = None
    support_tickets: int = 0
    login_frequency: int = 0
    purchase_frequency: int = 0
    last_activity_date: Optional[str] = None


class PredictionOut(BaseModel):
    churn_probability: float
    risk_level: str
    confidence: float
    drivers: List[str]
    model_version: Optional[str] = "rules-engine"


@app.get("/health")
def health() -> Dict[str, Any]:
    return {"status": "ok", "model_loaded": MODEL_PATH.exists()}


@app.post("/train-model", dependencies=[Depends(require_auth)])
async def train(file: UploadFile = File(...)) -> Dict[str, Any]:
    df = pd.read_csv(file.file)
    if "churned" not in df.columns:
        raise HTTPException(400, "CSV must include a 'churned' (0/1) label column")
    result = train_all_models(df, model_path=MODEL_PATH)
    return result


@app.post("/predict", response_model=PredictionOut)
def predict(c: CustomerIn) -> PredictionOut:

    print("\n===== CUSTOMER DATA RECEIVED =====")
    print(c.model_dump())
    print("==================================\n")

    return PredictionOut(
        **score_customer(
            c.model_dump(),
            model_path=MODEL_PATH
        )
    )


@app.get("/feature-importance", dependencies=[Depends(require_auth)])
def feature_importance() -> Dict[str, Any]:
    if not MODEL_PATH.exists():
        raise HTTPException(404, "No trained model")

    return {
        "features": top_features(MODEL_PATH)
    }


@app.get("/model-performance", dependencies=[Depends(require_auth)])
def model_performance() -> Dict[str, Any]:
    if not MODEL_PATH.exists():
        raise HTTPException(404, "No trained model")

    bundle = joblib.load(MODEL_PATH)

    return {
        "best_model": bundle["name"],
        "metrics": bundle.get("metrics", {})
    }