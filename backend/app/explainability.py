

import pandas as pd
import shap
import numpy as np

from .model import get_model, get_feature_names


def explain_transaction(
    features: dict,
    model_name: str = "random_forest",
    top: int = 10
):
    if model_name.lower() != "random_forest":
        raise ValueError(
            "SHAP is currently available only for Random Forest."
        )

    model = get_model(model_name)
    expected_features = get_feature_names(model)

    missing = set(expected_features) - set(features)
    extra = set(features) - set(expected_features)

    if missing or extra:
        raise ValueError({
            "missing_features": sorted(missing),
            "extra_features": sorted(extra)
        })

    # Prepare original input
    X = pd.DataFrame(
        [[features[name] for name in expected_features]],
        columns=expected_features
    )

    # Separate preprocessing from the final estimator
    if hasattr(model, "steps"):
        preprocessing = model[:-1]
        estimator = model.steps[-1][1]
        X_transformed = preprocessing.transform(X)
    else:
        estimator = model
        X_transformed = X

    # Identify the illicit class (class 1)
    classes = list(estimator.classes_)

    if 1 not in classes:
        raise ValueError("Class 1 (illicit) not found in model.")

    class_index = classes.index(1)

    # Calculate SHAP values
    explainer = shap.TreeExplainer(estimator)

    shap_values = explainer.shap_values(
        X_transformed,
        check_additivity=True
    )

    # Select SHAP values for the illicit class
    if isinstance(shap_values, list):
        values = np.asarray(shap_values[class_index])[0]
    else:
        values = np.asarray(shap_values)

        if values.ndim == 3:
            values = values[0, :, class_index]
        elif values.ndim == 2:
            values = values[0]
        else:
            raise ValueError(
                f"Unexpected SHAP shape: {values.shape}"
            )

    # Select the corresponding baseline
    base_values = np.asarray(explainer.expected_value)

    if base_values.ndim > 0 and base_values.size > 1:
        base_value = float(
            base_values.flatten()[class_index]
        )
    else:
        base_value = float(base_values.flatten()[0])

    # Get actual model probability for illicit class
    probabilities = estimator.predict_proba(X_transformed)[0]
    probability_illicit = float(probabilities[class_index])

    # Reconstruct prediction using ALL SHAP contributions
    shap_sum = float(np.sum(values))
    reconstructed_probability = base_value + shap_sum

    difference = abs(
        probability_illicit - reconstructed_probability
    )

    # Numerical tolerance
    additivity_valid = bool(
        np.isclose(
            probability_illicit,
            reconstructed_probability,
            atol=1e-4,
            rtol=1e-4
        )
    )

    # Build feature contributions
    contributions = []

    for name, value, shap_value in zip(
        expected_features,
        X.iloc[0].tolist(),
        values
    ):
        contributions.append({
            "feature": name,
            "feature_value": float(value),
            "shap_value": float(shap_value)
        })

    contributions.sort(
        key=lambda item: abs(item["shap_value"]),
        reverse=True
    )

    return {
        "model": model_name,
        "method": "SHAP TreeExplainer",
        "explained_class": "illicit",
        "base_value": base_value,
        "probability_illicit": probability_illicit,
        "shap_sum": shap_sum,
        "reconstructed_probability": float(
            reconstructed_probability
        ),
        "probability_difference": float(difference),
        "additivity_valid": additivity_valid,
        "features": contributions[:top]
    }


import pandas as pd
import shap
import numpy as np

from .model import get_model, get_feature_names


def explain_transaction(
    features: dict,
    model_name: str = "random_forest",
    top: int = 10
):
    if model_name.lower() != "random_forest":
        raise ValueError(
            "SHAP is currently available only for Random Forest."
        )

    model = get_model(model_name)
    expected_features = get_feature_names(model)

    missing = set(expected_features) - set(features)
    extra = set(features) - set(expected_features)

    if missing or extra:
        raise ValueError({
            "missing_features": sorted(missing),
            "extra_features": sorted(extra)
        })

    # Prepare original input
    X = pd.DataFrame(
        [[features[name] for name in expected_features]],
        columns=expected_features
    )

    # Separate preprocessing from the final estimator
    if hasattr(model, "steps"):
        preprocessing = model[:-1]
        estimator = model.steps[-1][1]
        X_transformed = preprocessing.transform(X)
    else:
        estimator = model
        X_transformed = X

    # Identify the illicit class (class 1)
    classes = list(estimator.classes_)

    if 1 not in classes:
        raise ValueError("Class 1 (illicit) not found in model.")

    class_index = classes.index(1)

    # Calculate SHAP values
    explainer = shap.TreeExplainer(estimator)

    shap_values = explainer.shap_values(
        X_transformed,
        check_additivity=True
    )

    # Select SHAP values for the illicit class
    if isinstance(shap_values, list):
        values = np.asarray(shap_values[class_index])[0]
    else:
        values = np.asarray(shap_values)

        if values.ndim == 3:
            values = values[0, :, class_index]
        elif values.ndim == 2:
            values = values[0]
        else:
            raise ValueError(
                f"Unexpected SHAP shape: {values.shape}"
            )

    # Select the corresponding baseline
    base_values = np.asarray(explainer.expected_value)

    if base_values.ndim > 0 and base_values.size > 1:
        base_value = float(
            base_values.flatten()[class_index]
        )
    else:
        base_value = float(base_values.flatten()[0])

    # Get actual model probability for illicit class
    probabilities = estimator.predict_proba(X_transformed)[0]
    probability_illicit = float(probabilities[class_index])

    # Reconstruct prediction using ALL SHAP contributions
    shap_sum = float(np.sum(values))
    reconstructed_probability = base_value + shap_sum

    difference = abs(
        probability_illicit - reconstructed_probability
    )

    # Numerical tolerance
    additivity_valid = bool(
        np.isclose(
            probability_illicit,
            reconstructed_probability,
            atol=1e-4,
            rtol=1e-4
        )
    )

    # Build feature contributions
    contributions = []

    for name, value, shap_value in zip(
        expected_features,
        X.iloc[0].tolist(),
        values
    ):
        contributions.append({
            "feature": name,
            "feature_value": float(value),
            "shap_value": float(shap_value)
        })

    contributions.sort(
        key=lambda item: abs(item["shap_value"]),
        reverse=True
    )

    return {
        "model": model_name,
        "method": "SHAP TreeExplainer",
        "explained_class": "illicit",
        "base_value": base_value,
        "probability_illicit": probability_illicit,
        "shap_sum": shap_sum,
        "reconstructed_probability": float(
            reconstructed_probability
        ),
        "probability_difference": float(difference),
        "additivity_valid": additivity_valid,
        "features": contributions[:top]
    }