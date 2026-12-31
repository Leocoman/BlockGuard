

from pathlib import Path
import joblib

MODEL_DIR = Path(__file__).resolve().parent.parent / "models"

MODEL_FILES = {
    "dummy": "dummy.joblib",
    "histgradientboosting": "histgradientboosting.joblib",
    "logistic_regression": "logistic_regression.joblib",
    "random_forest": "random_forest.joblib",
}

MODELS = {}

def load_models():
    global MODELS

    for name, filename in MODEL_FILES.items():
        path = MODEL_DIR / filename

        if not path.exists():
            raise FileNotFoundError(
                f"Model not found: {path}"
            )

        MODELS[name] = joblib.load(path)
        print(f"Loaded model: {name}")

    print("All models loaded successfully")


def get_model(name: str):
    if name not in MODELS:
        raise ValueError(f"Unknown model: {name}")

    return MODELS[name]


def get_feature_names(model):
    return list(model.feature_names_in_)


from pathlib import Path
import joblib

MODEL_DIR = Path(__file__).resolve().parent.parent / "models"

MODEL_FILES = {
    "dummy": "dummy.joblib",
    "histgradientboosting": "histgradientboosting.joblib",
    "logistic_regression": "logistic_regression.joblib",
    "random_forest": "random_forest.joblib",
}

MODELS = {}

def load_models():
    global MODELS

    for name, filename in MODEL_FILES.items():
        path = MODEL_DIR / filename

        if not path.exists():
            raise FileNotFoundError(
                f"Model not found: {path}"
            )

        MODELS[name] = joblib.load(path)
        print(f"Loaded model: {name}")

    print("All models loaded successfully")


def get_model(name: str):
    if name not in MODELS:
        raise ValueError(f"Unknown model: {name}")

    return MODELS[name]


def get_feature_names(model):
    return list(model.feature_names_in_)