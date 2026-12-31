
import { useState } from "react";
import {
  Search,
  ShieldAlert,
  ShieldCheck,
  LoaderCircle,
  AlertCircle,
  Cpu,
  Database,
  Activity,
  SlidersHorizontal,
  CheckCircle2,
  Info,
  Blocks,
  ExternalLink,
  BrainCircuit,
  LockKeyhole,
  Hash,
  RefreshCw,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ReferenceLine,
} from "recharts";

import api from "../services/api";

const MODELS = [
  { value: "histgradientboosting", label: "HistGradientBoosting" },
  { value: "random_forest", label: "Random Forest" },
  { value: "logistic_regression", label: "Logistic Regression" },
  { value: "dummy", label: "Dummy Baseline" },
];

const DEFAULT_SETTINGS = {
  threshold: 0.5,
  defaultModel: "histgradientboosting",
};

function getSavedSettings() {
  try {
    const saved = JSON.parse(
      localStorage.getItem("blockguard_settings") || "{}"
    );

    const modelAliases = {
      HistGradientBoosting: "histgradientboosting",
      "Random Forest": "random_forest",
      "Logistic Regression": "logistic_regression",
      Dummy: "dummy",
    };

    return {
      threshold:
        typeof saved.threshold === "number"
          ? saved.threshold
          : DEFAULT_SETTINGS.threshold,
      defaultModel:
        modelAliases[saved.defaultModel] ||
        saved.defaultModel ||
        DEFAULT_SETTINGS.defaultModel,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function formatProbability(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) return "N/A";

  return `${(number * 100).toFixed(2)}%`;
}

function formatDate(value) {
  if (!value) return "N/A";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleString();
}

function getErrorMessage(error, fallback) {
  const detail = error?.response?.data?.detail;

  if (typeof detail === "string") return detail;

  if (detail) return JSON.stringify(detail);

  return error?.message || fallback;
}

function getPredictionData(data) {
  const prediction = data?.prediction_data || data?.result || data;

  return {
    ...prediction,
    txId:
      prediction?.tx_id ??
      prediction?.txId ??
      data?.tx_id ??
      data?.txId,
    probability_licit:
      prediction?.probability_licit ??
      prediction?.probabilityLicit,
    probability_illicit:
      prediction?.probability_illicit ??
      prediction?.probabilityIllicit,
    classification:
      prediction?.classification ??
      prediction?.label ??
      (prediction?.prediction === 1 ? "Illicit" : undefined),
    prediction: prediction?.prediction,
    timestep: prediction?.timestep,
    original_class: prediction?.original_class,
    model: prediction?.model,
  };
}

function getShapFeatures(data) {
  const candidates = [
    data?.features,
    data?.feature_contributions,
    data?.shap_values,
    data?.explanations,
    data?.contributions,
  ];

  const source = candidates.find(Array.isArray) || [];

  return source
    .map((item) => {
      if (Array.isArray(item)) {
        return {
          feature: String(item[0]),
          value: Number(item[1]),
        };
      }

      return {
        feature:
          item?.feature ??
          item?.feature_name ??
          item?.name ??
          "Unknown feature",
        value: Number(
          item?.shap_value ??
          item?.contribution ??
          item?.value ??
          0
        ),
      };
    })
    .filter((item) => Number.isFinite(item.value))
    .sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
}

function ShapExplanation({ data, loading, error }) {
  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
        <div className="flex items-center gap-3 text-slate-300">
          <LoaderCircle className="animate-spin text-emerald-400" size={20} />
          Calculating SHAP explanations...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-5">
        <div className="flex items-center gap-2 text-amber-300">
          <Info size={18} />
          <span className="font-semibold">SHAP explanation unavailable</span>
        </div>
        <p className="mt-2 text-sm text-slate-400">{error}</p>
      </div>
    );
  }

  if (!data) return null;

  const features = getShapFeatures(data);

  const baseValue = Number(
    Array.isArray(data.base_value)
      ? data.base_value[data.base_value.length - 1]
      : data.base_value
  );

  const probability = Number(
    data.probability_illicit ??
    data.probability ??
    data.prediction_probability
  );

  const reconstructed = Number(
    data.reconstructed_probability
  );

  const shapSum = Number(data.shap_sum);

  const difference = Number(
    data.probability_difference ??
    (Number.isFinite(probability) && Number.isFinite(reconstructed)
      ? Math.abs(probability - reconstructed)
      : NaN)
  );

  const additivityValid =
    data.additivity_valid === true;

  const chartData = features.slice(0, 10).map((item) => ({
    ...item,
    color: item.value >= 0 ? "#f87171" : "#34d399",
  }));

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 md:p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <BrainCircuit className="text-emerald-400" size={21} />
            <h2 className="text-lg font-semibold text-white">
              SHAP Explainability
            </h2>
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Feature contributions to the model prediction.
          </p>
        </div>

        <span className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-300">
          Random Forest
        </span>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
          <p className="text-xs text-slate-500">Base value</p>
          <p className="mt-2 text-xl font-semibold text-white">
            {Number.isFinite(baseValue)
              ? baseValue.toFixed(6)
              : "N/A"}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
          <p className="text-xs text-slate-500">SHAP sum</p>
          <p className="mt-2 text-xl font-semibold text-white">
            {Number.isFinite(shapSum)
              ? shapSum.toFixed(6)
              : "N/A"}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
          <p className="text-xs text-slate-500">Model probability</p>
          <p className="mt-2 text-xl font-semibold text-emerald-400">
            {Number.isFinite(probability)
              ? probability.toFixed(6)
              : "N/A"}
          </p>
        </div>
      </div>

      <div className="mb-6 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-medium text-white">
            Top feature contributions
          </h3>
          <div className="flex flex-wrap gap-3 text-xs">
            <span className="flex items-center gap-1 text-rose-300">
              <span className="h-2 w-2 rounded-full bg-rose-400" />
              Positive contribution
            </span>
            <span className="flex items-center gap-1 text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Negative contribution
            </span>
          </div>
        </div>

        {chartData.length > 0 ? (
          <div className="h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#243248"
                  horizontal={false}
                />

                <XAxis
                  type="number"
                  stroke="#64748b"
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                />

                <YAxis
                  type="category"
                  dataKey="feature"
                  width={105}
                  stroke="#64748b"
                  tick={{ fill: "#cbd5e1", fontSize: 11 }}
                />

                <Tooltip
                  contentStyle={{
                    background: "#0f172a",
                    border: "1px solid #334155",
                    borderRadius: "10px",
                    color: "#fff",
                  }}
                  formatter={(value) => [
                    Number(value).toFixed(6),
                    "SHAP value",
                  ]}
                />

                <ReferenceLine x={0} stroke="#64748b" />

                <Bar dataKey="value" radius={[0, 5, 5, 0]}>
                  {chartData.map((item, index) => (
                    <Cell key={index} fill={item.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="py-8 text-center text-sm text-slate-500">
            No feature contributions were returned by the API.
          </p>
        )}
      </div>

      {features.length > 0 && (
        <div className="overflow-x-auto">
          <h3 className="mb-3 font-medium text-white">
            Feature contribution details
          </h3>

          <table className="w-full min-w-[400px] text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-left text-xs text-slate-500">
                <th className="px-3 py-3">Feature</th>
                <th className="px-3 py-3 text-right">SHAP value</th>
                <th className="px-3 py-3 text-right">Impact</th>
              </tr>
            </thead>

            <tbody>
              {features.slice(0, 10).map((item, index) => (
                <tr
                  key={`${item.feature}-${index}`}
                  className="border-b border-slate-800/60"
                >
                  <td className="px-3 py-3 text-slate-300">
                    {item.feature}
                  </td>

                  <td className="px-3 py-3 text-right font-mono text-slate-300">
                    {item.value.toFixed(6)}
                  </td>

                  <td
                    className={`px-3 py-3 text-right ${
                      item.value >= 0
                        ? "text-rose-400"
                        : "text-emerald-400"
                    }`}
                  >
                    {item.value >= 0 ? "Positive" : "Negative"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-6 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 className="font-semibold text-white">
            SHAP Mathematical Validation
          </h3>

          {additivityValid ? (
            <span className="flex items-center gap-1 rounded-lg bg-emerald-500/10 px-2 py-1 text-xs text-emerald-300">
              <CheckCircle2 size={14} />
              Valid
            </span>
          ) : (
            <span className="flex items-center gap-1 rounded-lg bg-amber-500/10 px-2 py-1 text-xs text-amber-300">
              <Info size={14} />
              Not validated
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <p className="text-xs text-slate-500">
              Reconstructed probability
            </p>
            <p className="mt-1 font-mono text-white">
              {Number.isFinite(reconstructed)
                ? reconstructed.toFixed(10)
                : "N/A"}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">
              Probability difference
            </p>
            <p className="mt-1 font-mono text-white">
              {Number.isFinite(difference)
                ? difference.toExponential(4)
                : "N/A"}
            </p>
          </div>
        </div>

        <p className="mt-4 text-xs leading-5 text-slate-500">
          SHAP explains the model output by decomposing the prediction
          into a base value and feature contributions. It does not
          establish the real-world ground truth of the transaction.
        </p>
      </div>
    </section>
  );
}

function BlockchainRegistration({
  result,
  txId,
  modelUsed,
  thresholdUsed,
  probability,
}) {
  const [loading, setLoading] = useState(false);
  const [recordResult, setRecordResult] = useState(null);
  const [error, setError] = useState("");

  const handleRecordBlockchain = async () => {
    const cleanTxId = String(result?.txId ?? txId ?? "").trim();

    if (!/^\d+$/.test(cleanTxId)) {
      setError("Invalid transaction ID.");
      return;
    }

    if (!modelUsed || thresholdUsed === null) {
      setError("Prediction configuration is unavailable.");
      return;
    }

    setLoading(true);
    setError("");
    setRecordResult(null);

    try {
      const response = await api.post(
        `/blockchain/record/${cleanTxId}`,
        null,
        {
          params: {
            model_name: modelUsed,
            threshold: thresholdUsed,
          },
        }
      );

      setRecordResult(response.data);
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Unable to register analysis on blockchain."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const blockchain = recordResult?.blockchain || {};
  const analysis = recordResult?.analysis || {};

  const transactionHash =
    blockchain.transaction_hash ||
    blockchain.tx_hash ||
    blockchain.hash ||
    blockchain.transactionHash ||
    recordResult?.transaction_hash ||
    recordResult?.tx_hash ||
    analysis?.transaction_hash ||
    analysis?.tx_hash;

  const explorerUrl = transactionHash
    ? `https://sepolia.etherscan.io/tx/${transactionHash}`
    : null;

  const riskScore = Number.isFinite(Number(probability))
    ? Math.round(Number(probability) * 100)
    : null;

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 md:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Blocks className="text-emerald-400" size={22} />
            <h2 className="text-lg font-semibold text-white">
              Blockchain Registration
            </h2>
          </div>

          <p className="mt-1 text-sm text-slate-400">
            Register the ML analysis in the Ethereum Sepolia network.
          </p>
        </div>

        <span className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-300">
          Ethereum Sepolia
        </span>
      </div>

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
          <p className="text-xs text-slate-500">Transaction ID</p>
          <p className="mt-2 font-mono text-sm text-white">
            {result?.txId ?? txId}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
          <p className="text-xs text-slate-500">ML model</p>
          <p className="mt-2 text-sm font-medium text-white">
            {MODELS.find((model) => model.value === modelUsed)?.label ||
              modelUsed ||
              "N/A"}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
          <p className="text-xs text-slate-500">Risk score</p>
          <p className="mt-2 text-xl font-semibold text-emerald-400">
            {riskScore !== null ? `${riskScore}/100` : "N/A"}
          </p>
        </div>
      </div>

      <div className="mb-5 flex items-start gap-3 rounded-xl border border-slate-700/70 bg-slate-950/50 p-4">
        <LockKeyhole className="mt-0.5 shrink-0 text-emerald-400" size={19} />
        <div>
          <p className="text-sm font-medium text-white">
            On-chain verification
          </p>
          <p className="mt-1 text-xs leading-5 text-slate-400">
            The backend sends the analysis to the FraudRegistry smart
            contract. The private key remains on the backend and is
            never sent to the frontend.
          </p>
        </div>
      </div>

      {!recordResult && (
        <button
          type="button"
          onClick={handleRecordBlockchain}
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
        >
          {loading ? (
            <>
              <LoaderCircle size={18} className="animate-spin" />
              Registering on blockchain...
            </>
          ) : (
            <>
              <Blocks size={18} />
              Record on Blockchain
            </>
          )}
        </button>
      )}

      {error && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-500/20 bg-rose-500/5 p-4 text-sm text-rose-300">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {recordResult && (
        <div className="mt-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
          <div className="flex items-center gap-2 text-emerald-300">
            <CheckCircle2 size={20} />
            <span className="font-semibold">
              Blockchain registration response received
            </span>
          </div>

          <p className="mt-2 text-sm text-slate-300">
            {recordResult.message ||
              "The backend returned a successful registration response."}
          </p>

          {transactionHash ? (
            <div className="mt-4">
              <p className="mb-2 text-xs text-slate-500">
                Blockchain transaction hash
              </p>

              <p className="break-all font-mono text-xs text-slate-300">
                {transactionHash}
              </p>

              <a
                href={explorerUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-emerald-400 hover:text-emerald-300"
              >
                View transaction on Etherscan
                <ExternalLink size={15} />
              </a>
            </div>
          ) : (
            <p className="mt-3 text-xs leading-5 text-amber-300">
              The API did not return a recognized transaction hash field.
              The registration response was received, but the explorer
              link cannot be generated until the actual hash is available.
            </p>
          )}

          <button
            type="button"
            onClick={handleRecordBlockchain}
            disabled={loading}
            className="mt-4 flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
          >
            <RefreshCw size={14} />
            Register again
          </button>
        </div>
      )}
    </section>
  );
}

export default function Transactions() {
  const savedSettings = getSavedSettings();

  const [modelName, setModelName] = useState(
    savedSettings.defaultModel
  );

  const [threshold, setThreshold] = useState(
    savedSettings.threshold
  );

  const [txId, setTxId] = useState("");
  const [thresholdUsed, setThresholdUsed] = useState(null);
  const [modelUsed, setModelUsed] = useState(null);

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [shapData, setShapData] = useState(null);
  const [shapLoading, setShapLoading] = useState(false);
  const [shapError, setShapError] = useState("");

  const handleAnalyze = async (event) => {
    event?.preventDefault();

    const cleanTxId = txId.trim();

    if (!cleanTxId) {
      setError("Please enter a transaction ID.");
      return;
    }

    if (!/^\d+$/.test(cleanTxId)) {
      setError("The transaction ID must contain only digits.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    setShapData(null);
    setShapError("");
    setThresholdUsed(null);
    setModelUsed(null);

    try {
      const response = await api.post(
        `/transactions/${cleanTxId}/predict`,
        null,
        {
          params: {
            model_name: modelName,
            threshold,
          },
        }
      );

      const prediction = getPredictionData(response.data);

      setResult(prediction);
      setModelUsed(modelName);
      setThresholdUsed(threshold);

      if (modelName === "random_forest") {
        setShapLoading(true);

        try {
          const shapResponse = await api.get(
            `/transactions/${cleanTxId}/explain`,
            {
              params: {
                model_name: "random_forest",
                top: 10,
              },
            }
          );

          setShapData(shapResponse.data);
        } catch (shapErr) {
          setShapError(
            getErrorMessage(
              shapErr,
              "Could not calculate SHAP explanation."
            )
          );
        } finally {
          setShapLoading(false);
        }
      }
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "An error occurred while analyzing the transaction."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const probabilityIllicit = Number(result?.probability_illicit);
  const probabilityLicit = Number(result?.probability_licit);

  const isIllicit =
    String(result?.classification || "").toLowerCase() === "illicit" ||
    result?.prediction === 1;

  const probabilityPercent = Number.isFinite(probabilityIllicit)
    ? probabilityIllicit
    : null;

  return (
    <div className="space-y-6 pb-8">
      <div>
        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3">
            <Activity className="text-emerald-400" size={23} />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-white">
              Transaction Analysis
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Analyze Bitcoin transactions using machine learning
              and blockchain verification.
            </p>
          </div>
        </div>
      </div>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 md:p-6">
        <div className="mb-5 flex items-center gap-2">
          <SlidersHorizontal className="text-emerald-400" size={20} />
          <h2 className="font-semibold text-white">
            Analysis Configuration
          </h2>
        </div>

        <form onSubmit={handleAnalyze} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Transaction ID
            </label>

            <div className="relative">
              <Database
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                size={18}
              />

              <input
                type="text"
                value={txId}
                onChange={(event) => setTxId(event.target.value)}
                placeholder="Example: 230425980"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-11 pr-4 text-white outline-none transition placeholder:text-slate-600 focus:border-emerald-500"
              />
            </div>

            <p className="mt-2 text-xs text-slate-500">
              Enter a transaction ID from the Elliptic dataset.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">
                Machine Learning Model
              </label>

              <select
                value={modelName}
                onChange={(event) => setModelName(event.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-emerald-500"
              >
                {MODELS.map((model) => (
                  <option key={model.value} value={model.value}>
                    {model.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-sm font-medium text-slate-300">
                  Classification Threshold
                </label>

                <span className="font-mono text-sm text-emerald-400">
                  {threshold.toFixed(2)}
                </span>
              </div>

              <input
                type="range"
                min="0.05"
                max="0.95"
                step="0.05"
                value={threshold}
                onChange={(event) =>
                  setThreshold(Number(event.target.value))
                }
                className="w-full accent-emerald-400"
              />

              <div className="mt-1 flex justify-between text-xs text-slate-500">
                <span>0.05</span>
                <span>0.95</span>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            {loading ? (
              <>
                <LoaderCircle size={18} className="animate-spin" />
                Analyzing transaction...
              </>
            ) : (
              <>
                <Search size={18} />
                Analyze Transaction
              </>
            )}
          </button>
        </form>

        {error && (
          <div className="mt-5 flex items-start gap-2 rounded-xl border border-rose-500/20 bg-rose-500/5 p-4 text-sm text-rose-300">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </section>

      {result && (
        <>
          <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 md:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  Prediction Result
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Transaction {result.txId ?? txId}
                </p>
              </div>

              {isIllicit ? (
                <span className="flex items-center gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-2 text-sm font-semibold text-rose-300">
                  <ShieldAlert size={18} />
                  Illicit
                </span>
              ) : (
                <span className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-2 text-sm font-semibold text-emerald-300">
                  <ShieldCheck size={18} />
                  Licit
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-5">
                <p className="text-sm text-slate-500">
                  Illicit probability
                </p>

                <p className="mt-2 text-3xl font-bold text-rose-400">
                  {formatProbability(result.probability_illicit)}
                </p>

                <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-rose-400 transition-all"
                    style={{
                      width: `${
                        Number.isFinite(probabilityIllicit)
                          ? Math.max(
                              0,
                              Math.min(100, probabilityIllicit * 100)
                            )
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-5">
                <p className="text-sm text-slate-500">
                  Licit probability
                </p>

                <p className="mt-2 text-3xl font-bold text-emerald-400">
                  {formatProbability(result.probability_licit)}
                </p>

                <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-emerald-400 transition-all"
                    style={{
                      width: `${
                        Number.isFinite(probabilityLicit)
                          ? Math.max(
                              0,
                              Math.min(100, probabilityLicit * 100)
                            )
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                <div className="flex items-center gap-2 text-slate-500">
                  <Hash size={15} />
                  <span className="text-xs">Transaction ID</span>
                </div>
                <p className="mt-2 break-all font-mono text-sm text-white">
                  {result.txId ?? txId}
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                <div className="flex items-center gap-2 text-slate-500">
                  <Cpu size={15} />
                  <span className="text-xs">Model</span>
                </div>
                <p className="mt-2 text-sm text-white">
                  {MODELS.find((model) => model.value === modelUsed)?.label ||
                    modelUsed}
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                <div className="flex items-center gap-2 text-slate-500">
                  <SlidersHorizontal size={15} />
                  <span className="text-xs">Threshold</span>
                </div>
                <p className="mt-2 font-mono text-sm text-white">
                  {thresholdUsed?.toFixed(2) ?? "N/A"}
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                <div className="flex items-center gap-2 text-slate-500">
                  <Activity size={15} />
                  <span className="text-xs">Timestep</span>
                </div>
                <p className="mt-2 text-sm text-white">
                  {result.timestep ?? "N/A"}
                </p>
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950/50 p-4">
              <div className="flex items-start gap-2">
                <Info size={17} className="mt-0.5 shrink-0 text-sky-400" />
                <div>
                  <p className="text-sm font-medium text-white">
                    Interpretation
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-400">
                    This result represents the prediction produced by the
                    selected machine learning model. The probability is
                    an estimate, not proof of illicit activity. The
                    classification depends on the selected threshold.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {modelUsed === "random_forest" && (
            <ShapExplanation
              data={shapData}
              loading={shapLoading}
              error={shapError}
            />
          )}

          <BlockchainRegistration
            result={result}
            txId={txId}
            modelUsed={modelUsed}
            thresholdUsed={thresholdUsed}
            probability={probabilityPercent}
          />
        </>
      )}
    </div>
  );
}
