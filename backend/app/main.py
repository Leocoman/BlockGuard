
from contextlib import asynccontextmanager
from .blockchain.bgu_service import bgu_service

import pandas as pd

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from .dataset import elliptic_dataset
from .feature_importance import get_feature_importance
from .blockchain.blockchain_service import blockchain_service
from .explainability import explain_transaction

from .model import (
    load_models,
    get_model,
    get_feature_names,
    MODELS
)

from .model_metrics import get_model_metrics

from .schemas import (
    PredictionRequest,
    PredictionResponse
)

from .history import (
    init_history_db,
    save_analysis,
    get_history,
    get_history_stats,
    get_analytics
)


# =========================================================
# APPLICATION LIFESPAN
# =========================================================

@asynccontextmanager
async def lifespan(app: FastAPI):
    load_models()
    init_history_db()
    yield


# =========================================================
# FASTAPI APPLICATION
# =========================================================

app = FastAPI(
    title="Blockchain Fraud Detection API",
    description="ML system for detecting suspicious blockchain transactions",
    version="1.0.0",
    lifespan=lifespan
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =========================================================
# GENERAL ENDPOINTS
# =========================================================

@app.get("/")
def home():
    return {
        "message": "Blockchain Fraud Detection API",
        "status": "running"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "models_loaded": list(MODELS.keys())
    }


@app.get("/models")
def list_models():
    return {
        "models": list(MODELS.keys())
    }


@app.get("/model-metrics")
def model_metrics():
    return get_model_metrics()


# =========================================================
# GENERAL MODEL PREDICTION
# =========================================================

@app.post("/predict", response_model=PredictionResponse)
def predict(request: PredictionRequest):

    try:
        model = get_model(request.model)

        expected_features = get_feature_names(model)

        missing = set(expected_features) - set(request.features)
        extra = set(request.features) - set(expected_features)

        if missing or extra:
            raise HTTPException(
                status_code=400,
                detail={
                    "missing_features": sorted(missing),
                    "extra_features": sorted(extra)
                }
            )

        if any(value is None for value in request.features.values()):
            raise HTTPException(
                status_code=400,
                detail="Features cannot contain null values"
            )

        X = pd.DataFrame(
            [request.features],
            columns=expected_features
        )

        prediction = int(model.predict(X)[0])

        probabilities = model.predict_proba(X)[0]
        classes = list(model.classes_)

        probability_licit = float(
            probabilities[classes.index(0)]
        )

        probability_illicit = float(
            probabilities[classes.index(1)]
        )

        if request.threshold is not None:
            prediction = int(
                probability_illicit >= request.threshold
            )

        classification = (
            "illicit" if prediction == 1 else "licit"
        )

        return PredictionResponse(
            model=request.model,
            prediction=prediction,
            classification=classification,
            probability_licit=probability_licit,
            probability_illicit=probability_illicit
        )

    except HTTPException:
        raise

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )


# =========================================================
# TRANSACTION DATASET
# =========================================================

@app.get("/transactions/{tx_id}")
def get_transaction(tx_id: int):

    transaction = elliptic_dataset.get_transaction(tx_id)

    if transaction is None:
        raise HTTPException(
            status_code=404,
            detail=f"Transaction {tx_id} not found"
        )

    return transaction


# =========================================================
# PREDICT A DATASET TRANSACTION
# =========================================================

@app.post("/transactions/{tx_id}/predict")
def predict_transaction(
    tx_id: int,
    model_name: str = "histgradientboosting",
    threshold: float | None = None
):

    if threshold is not None and not 0 <= threshold <= 1:
        raise HTTPException(
            status_code=400,
            detail="Threshold must be between 0 and 1"
        )

    transaction = elliptic_dataset.get_transaction(tx_id)

    if transaction is None:
        raise HTTPException(
            status_code=404,
            detail=f"Transaction {tx_id} not found"
        )

    try:
        model = get_model(model_name)
        expected_features = get_feature_names(model)

        features = transaction["features"]

        missing = set(expected_features) - set(features)
        extra = set(features) - set(expected_features)

        if missing or extra:
            raise HTTPException(
                status_code=400,
                detail={
                    "missing_features": sorted(missing),
                    "extra_features": sorted(extra)
                }
            )

        X = pd.DataFrame(
            [features],
            columns=expected_features
        )

        probabilities = model.predict_proba(X)[0]
        classes = list(model.classes_)

        probability_licit = float(
            probabilities[classes.index(0)]
        )

        probability_illicit = float(
            probabilities[classes.index(1)]
        )

        if threshold is None:
            prediction = int(model.predict(X)[0])
        else:
            prediction = int(
                probability_illicit >= threshold
            )

        classification = (
            "illicit" if prediction == 1 else "licit"
        )

        history_id = save_analysis(
            tx_id=transaction["txId"],
            timestep=transaction["timestep"],
            original_class=transaction["original_class"],
            model=model_name,
            prediction=prediction,
            classification=classification,
            probability_licit=probability_licit,
            probability_illicit=probability_illicit,
            threshold=threshold
        )

        return {
            "history_id": history_id,
            "txId": transaction["txId"],
            "timestep": transaction["timestep"],
            "original_class": transaction["original_class"],
            "model": model_name,
            "prediction": prediction,
            "classification": classification,
            "probability_licit": probability_licit,
            "probability_illicit": probability_illicit
        }

    except HTTPException:
        raise

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )


# =========================================================
# LOCAL PREDICTION HISTORY (SQLITE)
# =========================================================

@app.get("/history")
def list_history(limit: int = 100):

    if limit < 1 or limit > 500:
        raise HTTPException(
            status_code=400,
            detail="Limit must be between 1 and 500"
        )

    return {
        "history": get_history(limit)
    }


@app.get("/history/stats")
def history_statistics():
    return get_history_stats()


@app.get("/analytics")
def analytics():
    return get_analytics()


# =========================================================
# MODEL EVALUATION
# =========================================================

@app.get("/model-confusion-matrix/{model_name}")
def model_confusion_matrix(model_name: str):

    metrics = get_model_metrics()

    normalized_name = (
        model_name.lower()
        .replace("_", "")
        .replace(" ", "")
    )

    for model in metrics["models"]:

        current_name = (
            model["name"].lower()
            .replace("_", "")
            .replace(" ", "")
        )

        if current_name == normalized_name:

            matrix = model.get("confusion_matrix")

            if matrix is None:
                raise HTTPException(
                    status_code=404,
                    detail="Confusion matrix not available"
                )

            return {
                "model": model["name"],
                **matrix
            }

    raise HTTPException(
        status_code=404,
        detail="Model not found"
    )


@app.get("/feature-importance/{model_name}")
def feature_importance(
    model_name: str,
    top: int = 15
):

    if top < 1 or top > 165:
        raise HTTPException(
            status_code=400,
            detail="top must be between 1 and 165"
        )

    try:
        return get_feature_importance(
            model_name.replace("_", " "),
            top
        )

    except ValueError as error:
        raise HTTPException(
            status_code=404,
            detail=str(error)
        )

    except FileNotFoundError as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )


# =========================================================
# MODEL EXPLAINABILITY
# =========================================================

@app.get("/transactions/{tx_id}/explain")
def explain_transaction_endpoint(
    tx_id: int,
    model_name: str = "random_forest",
    top: int = 10
):

    if top < 1 or top > 165:
        raise HTTPException(
            status_code=400,
            detail="top must be between 1 and 165"
        )

    transaction = elliptic_dataset.get_transaction(tx_id)

    if transaction is None:
        raise HTTPException(
            status_code=404,
            detail=f"Transaction {tx_id} not found"
        )

    try:
        result = explain_transaction(
            features=transaction["features"],
            model_name=model_name,
            top=top
        )

        return {
            "txId": transaction["txId"],
            "timestep": transaction["timestep"],
            "original_class": transaction["original_class"],
            **result
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )


# =========================================================
# BLOCKCHAIN - CONNECTION STATUS
# =========================================================

@app.get("/blockchain/status")
def blockchain_status():
    """
    Check Sepolia connection, deployed contract
    and analyzer wallet authorization.
    """

    try:
        return blockchain_service.get_connection()

    except Exception as error:
        raise HTTPException(
            status_code=503,
            detail=f"Blockchain connection failed: {str(error)}"
        )


# =========================================================
# BLOCKCHAIN - RECORD ML ANALYSIS
# =========================================================

@app.post("/blockchain/record/{tx_id}")
def record_transaction_on_blockchain(
    tx_id: int,
    model_name: str = "histgradientboosting",
    threshold: float | None = None
):
    """
    Analyze a dataset transaction and record
    its classification on the FraudRegistry contract.
    """

    if threshold is not None and not 0 <= threshold <= 1:
        raise HTTPException(
            status_code=400,
            detail="Threshold must be between 0 and 1"
        )

    transaction = elliptic_dataset.get_transaction(tx_id)

    if transaction is None:
        raise HTTPException(
            status_code=404,
            detail=f"Transaction {tx_id} not found"
        )

    try:
        model = get_model(model_name)

        expected_features = get_feature_names(model)
        features = transaction["features"]

        missing = set(expected_features) - set(features)
        extra = set(features) - set(expected_features)

        if missing or extra:
            raise HTTPException(
                status_code=400,
                detail={
                    "missing_features": sorted(missing),
                    "extra_features": sorted(extra)
                }
            )

        X = pd.DataFrame(
            [features],
            columns=expected_features
        )

        probabilities = model.predict_proba(X)[0]
        classes = list(model.classes_)

        probability_licit = float(
            probabilities[classes.index(0)]
        )

        probability_illicit = float(
            probabilities[classes.index(1)]
        )

        if threshold is None:
            prediction = int(model.predict(X)[0])
        else:
            prediction = int(
                probability_illicit >= threshold
            )

        classification = (
            "illicit" if prediction == 1 else "licit"
        )

        risk_score = max(
            0,
            min(100, round(probability_illicit * 100))
        )

        blockchain_result = blockchain_service.record_analysis(
            tx_id=tx_id,
            risk_score=risk_score,
            is_illicit=bool(prediction == 1),
            model_version=model_name
        )

        return {
            "success": True,
            "message": "Analysis successfully recorded on blockchain",
            "analysis": {
                "tx_id": tx_id,
                "model": model_name,
                "classification": classification,
                "prediction": prediction,
                "probability_licit": probability_licit,
                "probability_illicit": probability_illicit,
                "risk_score": risk_score
            },
            "blockchain": blockchain_result
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Blockchain recording failed: {str(error)}"
        )


# =========================================================
# BLOCKCHAIN - GET ANALYSIS BY DATASET TRANSACTION ID
# =========================================================

@app.get("/blockchain/analysis/{tx_id}")
def get_blockchain_analysis(tx_id: int):
    """
    Retrieve a transaction analysis from FraudRegistry.
    """

    try:
        result = blockchain_service.get_analysis(tx_id)

        if not result["exists"]:
            raise HTTPException(
                status_code=404,
                detail="Analysis not found on blockchain"
            )

        return {
            "success": True,
            "blockchain_analysis": result
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Blockchain query failed: {str(error)}"
        )


# =========================================================
# BLOCKCHAIN - REAL SMART CONTRACT EVENT HISTORY
# =========================================================

@app.get("/blockchain/history")
def blockchain_history(
    limit: int = Query(default=50, ge=1, le=200),
    from_block: int | None = Query(default=None, ge=0)
):
    """
    Retrieve real AnalysisRecorded events from FraudRegistry.

    Default behavior scans the most recent 10,000 blocks.
    Provide from_block to scan from a specific block.
    """

    try:
        return blockchain_service.get_recent_analyses(
            limit=limit,
            from_block=from_block
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:
        raise HTTPException(
            status_code=503,
            detail=f"Blockchain history query failed: {str(error)}"
        )


# =========================================================
# BGU TOKEN ENDPOINTS
# =========================================================

@app.get("/bgu/status")
def bgu_status():
    try:
        result = bgu_service.connect()
        return {
            "status": "connected",
            "message": "BGU contract connected successfully",
            **result
        }
    except Exception as error:
        raise HTTPException(
            status_code=503,
            detail=f"BGU connection failed: {str(error)}"
        )

@app.get("/bgu/info")
def bgu_info():
    try:
        return bgu_service.get_token_info()
    except Exception as error:
        raise HTTPException(
            status_code=503,
            detail=f"Unable to retrieve BGU information: {str(error)}"
        )

@app.get("/bgu/balance/{wallet_address}")
def bgu_balance(wallet_address: str):
    try:
        return bgu_service.get_balance(wallet_address)
    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )
    except Exception as error:
        raise HTTPException(
            status_code=503,
            detail=f"Unable to retrieve BGU balance: {str(error)}"
        )



# =========================================================
# BGU TOKEN - TRANSFER HISTORY
# =========================================================

@app.get("/bgu/transfers")
def bgu_transfer_history(
    limit: int = Query(default=100, ge=1, le=500),
    from_block: int | None = Query(default=None, ge=0),
    to_block: int | None = Query(default=None, ge=0),
    scan_blocks: int = Query(default=1000, ge=1, le=10000)
):
    """
    Retrieve real ERC20 Transfer events from the BGU contract.

    Returns:
        - Transaction hash
        - Sender address
        - Receiver address
        - BGU amount
        - Block number
        - Timestamp
        - Etherscan transaction URL
    """

    try:
        return bgu_service.get_transfer_history(
            from_block=from_block,
            to_block=to_block,
            limit=limit,
            scan_blocks=scan_blocks
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:
        raise HTTPException(
            status_code=503,
            detail=f"Unable to retrieve BGU transfer history: {str(error)}"
        )
