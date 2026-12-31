
import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://127.0.0.1:8004",
  headers: {
    "Content-Type": "application/json",
  },
});

export const getHealth = async () => {
  const response = await api.get("/health");
  return response.data;
};

export const getModels = async () => {
  const response = await api.get("/models");
  return response.data;
};

export const predictTransaction = async (payload) => {
  const response = await api.post("/predict", payload);
  return response.data;
};


export const analyzeTransaction = async (
  txId,
  modelName = "histgradientboosting",
  threshold = 0.5
) => {
  const response = await api.post(
    `/transactions/${txId}/predict`,
    null,
    {
      params: {
        model_name: modelName,
        threshold,
      },
    }
  );

  return response.data;
};

export default api;
