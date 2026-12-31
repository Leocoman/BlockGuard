

MODEL_METRICS = {
    "HistGradientBoosting": {
        "accuracy": 0.975054,
        "precision": 0.975637,
        "recall": 0.998483,
        "f1": 0.986928,
        "roc_auc": 0.954723,
        "pr_auc": 0.996819,
        "confusion_matrix": {
            "labels": ["Licit", "Illicit"],
            "matrix": [
                [373, 263],
                [16, 10532]
            ]
        }
    },

    "Random Forest": {
        "accuracy": 0.974785,
        "precision": 0.974838,
        "recall": 0.999052,
        "f1": 0.986797,
        "roc_auc": 0.938905,
        "pr_auc": 0.995563,
        "confusion_matrix": {
            "labels": ["Licit", "Illicit"],
            "matrix": [
                [364, 272],
                [10, 10538]
            ]
        }
    },

    "Logistic Regression": {
        "accuracy": 0.820011,
        "precision": 0.982803,
        "recall": 0.823568,
        "f1": 0.896168,
        "roc_auc": 0.890687,
        "pr_auc": 0.991957,
        "confusion_matrix": {
            "labels": ["Licit", "Illicit"],
            "matrix": [
                [484, 152],
                [1861, 8687]
            ]
        }
    },

    "Dummy": {
        "accuracy": 0.943133,
        "precision": 0.943133,
        "recall": 1.000000,
        "f1": 0.970734,
        "roc_auc": 0.500000,
        "pr_auc": 0.943133,
        "confusion_matrix": {
            "labels": ["Licit", "Illicit"],
            "matrix": [
                [0, 636],
                [0, 10548]
            ]
        }
    }
}

def get_model_metrics():
    return {
        "dataset": "Elliptic Bitcoin Transaction Dataset",
        "test_samples": 11184,
        "features": 165,
        "positive_class": "illicit",
        "models": [
            {
                "name": name,
                **metrics
            }
            for name, metrics in MODEL_METRICS.items()
        ]
    }


MODEL_METRICS = {
    "HistGradientBoosting": {
        "accuracy": 0.975054,
        "precision": 0.975637,
        "recall": 0.998483,
        "f1": 0.986928,
        "roc_auc": 0.954723,
        "pr_auc": 0.996819,
        "confusion_matrix": {
            "labels": ["Licit", "Illicit"],
            "matrix": [
                [373, 263],
                [16, 10532]
            ]
        }
    },

    "Random Forest": {
        "accuracy": 0.974785,
        "precision": 0.974838,
        "recall": 0.999052,
        "f1": 0.986797,
        "roc_auc": 0.938905,
        "pr_auc": 0.995563,
        "confusion_matrix": {
            "labels": ["Licit", "Illicit"],
            "matrix": [
                [364, 272],
                [10, 10538]
            ]
        }
    },

    "Logistic Regression": {
        "accuracy": 0.820011,
        "precision": 0.982803,
        "recall": 0.823568,
        "f1": 0.896168,
        "roc_auc": 0.890687,
        "pr_auc": 0.991957,
        "confusion_matrix": {
            "labels": ["Licit", "Illicit"],
            "matrix": [
                [484, 152],
                [1861, 8687]
            ]
        }
    },

    "Dummy": {
        "accuracy": 0.943133,
        "precision": 0.943133,
        "recall": 1.000000,
        "f1": 0.970734,
        "roc_auc": 0.500000,
        "pr_auc": 0.943133,
        "confusion_matrix": {
            "labels": ["Licit", "Illicit"],
            "matrix": [
                [0, 636],
                [0, 10548]
            ]
        }
    }
}

def get_model_metrics():
    return {
        "dataset": "Elliptic Bitcoin Transaction Dataset",
        "test_samples": 11184,
        "features": 165,
        "positive_class": "illicit",
        "models": [
            {
                "name": name,
                **metrics
            }
            for name, metrics in MODEL_METRICS.items()
        ]
    }