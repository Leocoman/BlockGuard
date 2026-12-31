

import json
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
IMPORTANCE_FILE = DATA_DIR / "feature_importance.json"


def get_feature_importance(model_name: str, top: int = 15):
    if not IMPORTANCE_FILE.exists():
        raise FileNotFoundError(
            "Feature importance file not found"
        )

    with open(IMPORTANCE_FILE, "r", encoding="utf-8") as file:
        data = json.load(file)

    results = [
        item for item in data
        if item["model"].lower() == model_name.lower()
    ]

    if not results:
        raise ValueError("Model not found")

    results.sort(
        key=lambda item: item["importance"],
        reverse=True
    )

    return {
        "model": model_name,
        "method": "Permutation Importance",
        "features": results[:top]
    }


import json
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
IMPORTANCE_FILE = DATA_DIR / "feature_importance.json"


def get_feature_importance(model_name: str, top: int = 15):
    if not IMPORTANCE_FILE.exists():
        raise FileNotFoundError(
            "Feature importance file not found"
        )

    with open(IMPORTANCE_FILE, "r", encoding="utf-8") as file:
        data = json.load(file)

    results = [
        item for item in data
        if item["model"].lower() == model_name.lower()
    ]

    if not results:
        raise ValueError("Model not found")

    results.sort(
        key=lambda item: item["importance"],
        reverse=True
    )

    return {
        "model": model_name,
        "method": "Permutation Importance",
        "features": results[:top]
    }