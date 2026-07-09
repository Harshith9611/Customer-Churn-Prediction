"""ML training and inference helpers."""
from __future__ import annotations
from pathlib import Path
from typing import Any, Dict, List

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score, f1_score, precision_score, recall_score, roc_auc_score,
)
from sklearn.model_selection import cross_val_score, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.tree import DecisionTreeClassifier

try:
    from xgboost import XGBClassifier
    HAS_XGB = True
except Exception:
    HAS_XGB = False


NUMERIC = ["age", "tenure_months", "monthly_charges", "login_frequency",
           "purchase_frequency", "support_tickets"]
CATEGORICAL = ["gender", "city", "subscription_plan", "contract_type"]


def _preprocessor() -> ColumnTransformer:
    return ColumnTransformer([
        ("num", Pipeline([("imp", SimpleImputer(strategy="median")),
                          ("sc", StandardScaler())]), NUMERIC),
        ("cat", Pipeline([("imp", SimpleImputer(strategy="constant", fill_value="unknown")),
                          ("oh", OneHotEncoder(handle_unknown="ignore"))]), CATEGORICAL),
    ])


def _models() -> Dict[str, Any]:
    out: Dict[str, Any] = {
        "logistic_regression": LogisticRegression(max_iter=1000),
        "decision_tree": DecisionTreeClassifier(max_depth=8, random_state=42),
        "random_forest": RandomForestClassifier(n_estimators=200, random_state=42, n_jobs=-1),
    }
    if HAS_XGB:
        out["xgboost"] = XGBClassifier(
            n_estimators=300, max_depth=6, learning_rate=0.1,
            eval_metric="logloss", use_label_encoder=False, random_state=42,
        )
    return out


def train_all_models(df: pd.DataFrame, model_path: Path) -> Dict[str, Any]:
    y = df["churned"].astype(int)
    X = df.drop(columns=["churned"], errors="ignore")
    for col in NUMERIC + CATEGORICAL:
        if col not in X.columns:
            X[col] = np.nan if col in NUMERIC else "unknown"

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    pre = _preprocessor()

    metrics: Dict[str, Dict[str, float]] = {}
    best_name, best_pipe, best_f1 = "", None, -1.0
    for name, clf in _models().items():
        pipe = Pipeline([("pre", pre), ("clf", clf)])
        pipe.fit(X_train, y_train)
        pred = pipe.predict(X_test)
        proba = pipe.predict_proba(X_test)[:, 1] if hasattr(pipe, "predict_proba") else pred
        cv = cross_val_score(pipe, X, y, cv=3, scoring="f1").mean()
        m = {
            "accuracy": float(accuracy_score(y_test, pred)),
            "precision": float(precision_score(y_test, pred, zero_division=0)),
            "recall": float(recall_score(y_test, pred, zero_division=0)),
            "f1": float(f1_score(y_test, pred, zero_division=0)),
            "roc_auc": float(roc_auc_score(y_test, proba)) if len(set(y_test)) > 1 else 0.0,
            "cv_f1": float(cv),
        }
        metrics[name] = m
        if m["f1"] > best_f1:
            best_name, best_pipe, best_f1 = name, pipe, m["f1"]

    if best_pipe is not None:
        joblib.dump(
    {
        "pipeline": best_pipe,
        "name": best_name,
        "feature_columns": NUMERIC + CATEGORICAL,
        "metrics": metrics,
    },
    model_path,
)

    return {"best_model": best_name, "metrics": metrics, "saved_to": str(model_path)}


def score_customer(c: Dict[str, Any], model_path: Path) -> Dict[str, Any]:
    drivers: List[str] = []

    if c.get("tenure_months", 0) < 6:
        drivers.append("Low tenure")

    if (c.get("contract_type") or "").lower().find("month") >= 0:
        drivers.append("Month-to-month contract")

    if c.get("support_tickets", 0) >= 3:
        drivers.append("High support tickets")

    if c.get("login_frequency", 0) <= 3:
        drivers.append("Low login frequency")

    if model_path.exists():
        bundle = joblib.load(model_path)
        pipe = bundle["pipeline"]
        model_version = bundle.get("name", "ml-model")

        row = pd.DataFrame([
            {k: c.get(k) for k in NUMERIC + CATEGORICAL}
        ])

        print("\n========== MODEL INPUT ==========")
        print(row)
        print("=================================\n")

        proba = float(pipe.predict_proba(row)[0, 1])

        confidence = max(proba, 1 - proba)

    else:
        model_version = "rules-engine"
        score = 0.05

        if c.get("tenure_months", 0) < 6:
            score += 0.25

        if (c.get("contract_type") or "").lower().find("month") >= 0:
            score += 0.20

        score += min(0.20, c.get("support_tickets", 0) * 0.04)

        if c.get("login_frequency", 0) <= 3:
            score += 0.15

        proba = min(0.99, max(0.01, score))
        confidence = 0.70

    risk = "high" if proba >= 0.7 else "medium" if proba >= 0.4 else "low"

    return {
        "churn_probability": round(proba, 4),
        "risk_level": risk,
        "confidence": round(confidence, 4),
        "drivers": drivers,
        "model_version": model_version,
    }


def top_features(model_path: Path) -> List[Dict[str, Any]]:
    bundle = joblib.load(model_path)
    pipe = bundle["pipeline"]
    clf = pipe.named_steps["clf"]
    pre = pipe.named_steps["pre"]
    try:
        feat_names = pre.get_feature_names_out().tolist()
    except Exception:
        feat_names = NUMERIC + CATEGORICAL
    importances: List[float]
    if hasattr(clf, "feature_importances_"):
        importances = clf.feature_importances_.tolist()
    elif hasattr(clf, "coef_"):
        importances = np.abs(clf.coef_[0]).tolist()
    else:
        return []
    pairs = sorted(zip(feat_names, importances), key=lambda x: x[1], reverse=True)[:10]
    return [{"feature": n, "importance": float(v)} for n, v in pairs]
