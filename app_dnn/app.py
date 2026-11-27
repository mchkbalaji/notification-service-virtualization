import os
from pathlib import Path
from typing import Literal

os.environ.setdefault("KERAS_BACKEND", "torch")

import joblib
import numpy as np
import pandas as pd

load_keras_model = None
try:
    import keras
    load_keras_model = keras.models.load_model
except ImportError:
    try:
        import tensorflow as tf
        load_keras_model = tf.keras.models.load_model
    except ImportError:
        pass

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field


# --------------------------------------------------
# 1. Paths and configuration
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent

LOCAL_MODEL = BASE_DIR / "optimized_dnn.keras"
LOCAL_PREPROCESSOR = BASE_DIR / "preprocessor.joblib"

MODEL_PATH = LOCAL_MODEL if LOCAL_MODEL.exists() else (
    BASE_DIR / r"C:\Users\Admin\Documents\Bank - Agentic Fraud Detector Design\FraudDetect_BK\FraudDNN\models_&_preprocessor\optimized_dnn.keras"
)
PREPROCESSOR_PATH = LOCAL_PREPROCESSOR if LOCAL_PREPROCESSOR.exists() else (
    BASE_DIR / r"C:\Users\Admin\Documents\Bank - Agentic Fraud Detector Design\FraudDetect_BK\FraudDNN\models_&_preprocessor\preprocessor.joblib"
)

# Baseline threshold from current experiments.
FRAUD_THRESHOLD = 0.50


# --------------------------------------------------
# 2. Create the FastAPI application
# --------------------------------------------------

app = FastAPI(
    title="UPI Fraud Detection API",
    description="DNN-based transaction fraud risk scoring API",
    version="1.0.0",
)

frontend_origin = os.getenv("FRONTEND_ORIGIN", "")

allowed_origins = (
    [origin.strip() for origin in frontend_origin.split(",") if origin.strip()]
    if frontend_origin
    else ["*"]
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


# --------------------------------------------------
# 3. Define the expected transaction input
# --------------------------------------------------

class TransactionRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    amount: float = Field(gt=0, description="Transaction amount")
    hour_of_day: int = Field(ge=0, le=23)
    day_of_week: Literal[
        "Monday", "Tuesday", "Wednesday", "Thursday",
        "Friday", "Saturday", "Sunday"
    ]

    time_since_last_txn_min: float = Field(ge=0)
    failed_attempts_last_24h: int = Field(ge=0)
    transaction_velocity: float = Field(ge=0)
    amount_deviation_score: float
    user_loyalty_score: float
    account_age_days: int = Field(ge=0)

    payment_app: str
    device_type: str
    user_kyc_status: str
    user_city_tier: str
    receiver_type: str

    is_weekend: Literal[0, 1]
    is_night_transaction: Literal[0, 1]
    new_device_flag: Literal[0, 1]
    ip_location_mismatch: Literal[0, 1]
    is_high_risk_user: Literal[0, 1]


# --------------------------------------------------
# 4. Load the trained model and preprocessor
# --------------------------------------------------

model = None
preprocessor = None
load_error = None

try:
    if not MODEL_PATH.exists():
        raise FileNotFoundError(f"Model file not found: {MODEL_PATH}")

    if not PREPROCESSOR_PATH.exists():
        raise FileNotFoundError(
            f"Preprocessor file not found: {PREPROCESSOR_PATH}"
        )

    if load_keras_model is None:
        raise ImportError("Neither keras nor tensorflow is available to load model")

    model = load_keras_model(MODEL_PATH)
    preprocessor = joblib.load(PREPROCESSOR_PATH)

except Exception as exc:
    load_error = str(exc)
    print(f"Artifact loading failed: {load_error}")


# --------------------------------------------------
# 5. Endpoint 1: API information
# --------------------------------------------------

@app.get("/")
def home():
    return {
        "name": "UPI Fraud Detection API",
        "description": "DNN-based transaction risk scoring API",
        "version": "1.0.0",
        "docs": "/docs",
    }


# --------------------------------------------------
# 6. Endpoint 2: Health check
# --------------------------------------------------

@app.get("/health")
def health():
    if model is None or preprocessor is None:
        raise HTTPException(
            status_code=503,
            detail={
                "status": "unhealthy",
                "reason": load_error or "Model artifacts are unavailable",
            },
        )

    return {
        "status": "healthy",
        "model_loaded": True,
        "preprocessor_loaded": True,
    }


# --------------------------------------------------
# 7. Endpoint 3: Predict transaction fraud risk
# --------------------------------------------------

@app.post("/predict")
def predict(transaction: TransactionRequest):
    if model is None or preprocessor is None:
        raise HTTPException(
            status_code=503,
            detail="Model is not available",
        )

    try:
        # Convert the request into one-row tabular data.
        transaction_df = pd.DataFrame(
            [transaction.model_dump()]
        )

        # Apply the EXACT fitted preprocessing pipeline
        # used during model training.
        processed_data = preprocessor.transform(transaction_df)
        processed_data = np.asarray(processed_data, dtype=np.float32)

        # Generate the fraud probability.
        raw_pred = model.predict(processed_data, verbose=0)
        probability = float(np.asarray(raw_pred).reshape(-1)[0])

        if not np.isfinite(probability) or not 0 <= probability <= 1:
            raise ValueError("Model returned an invalid probability")

        # Classification at the current baseline threshold.
        is_fraud_predicted = probability >= FRAUD_THRESHOLD

        if probability > 0.70:
            risk_level = "HIGH RISK"
            suggested_action = "STEP_UP_VERIFICATION"
        elif probability > 0.35:
            risk_level = "MEDIUM RISK"
            suggested_action = "VERIFY_CUSTOMER"
        else:
            risk_level = "LOW RISK"
            suggested_action = "CONTINUE_SIMULATED_FLOW"

        return {
            "transaction_reference": None,
            "fraud_probability": round(probability, 4),
            "fraud_risk_percent": round(probability * 100, 2),
            "is_fraud_predicted": bool(is_fraud_predicted),
            "risk_level": risk_level,
            "suggested_action": suggested_action,
            "prediction": {
                "fraud_probability": round(probability, 4),
                "fraud_risk_percent": round(probability * 100, 2),
                "is_fraud_predicted": bool(is_fraud_predicted),
                "threshold": FRAUD_THRESHOLD,
                "risk_level": risk_level,
                "suggested_action": suggested_action,
            },
            "message": (
                "Elevated fraud risk detected. Additional verification "
                "is recommended."
                if "HIGH" in risk_level
                else "Transaction risk assessment completed."
            ),
            "model": "optimized_DNN",
            "note": (
                "This is a model risk assessment, not proof of fraud "
                "or a real payment authorization."
            ),
        }

    except (ValueError, TypeError) as exc:
        raise HTTPException(
            status_code=422,
            detail=f"Unable to process transaction features: {exc}",
        ) from exc

    except Exception as exc:
        print(f"Prediction failed: {type(exc).__name__}: {exc}")
        raise HTTPException(
            status_code=500,
            detail="Prediction failed",
        ) from exc
