

from pydantic import BaseModel, Field
from typing import Optional


class PredictionRequest(BaseModel):
    model: str = "histgradientboosting"

    features: dict[str, Optional[float]]

    threshold: Optional[float] = Field(
        default=None,
        ge=0,
        le=1
    )


class PredictionResponse(BaseModel):
    model: str
    prediction: int
    classification: str
    probability_licit: float
    probability_illicit: float


from pydantic import BaseModel, Field
from typing import Optional


class PredictionRequest(BaseModel):
    model: str = "histgradientboosting"

    features: dict[str, Optional[float]]

    threshold: Optional[float] = Field(
        default=None,
        ge=0,
        le=1
    )


class PredictionResponse(BaseModel):
    model: str
    prediction: int
    classification: str
    probability_licit: float
    probability_illicit: float
