
import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

import api from "../services/api";

// --------------------------------------------------
// CONSTANTS
// --------------------------------------------------

const COLORS = [
  "#38d6a5",
  "#638cff",
  "#f5b942",
  "#a78bfa",
  "#fb7185",
  "#22d3ee",
];

const cardStyle =
  "rounded-xl border border-[#243248] bg-[#101b2b] p-5";

const metricLabels = {
  accuracy: "Accuracy",
  precision: "Precision",
  recall: "Recall",
  f1: "F1-score",
  roc_auc: "ROC-AUC",
  pr_auc: "PR-AUC",
};

// --------------------------------------------------
// API FUNCTIONS
// --------------------------------------------------

const fetchFeatureImportance = async (modelName) => {
  try {
    const response = await api.get(
      `/feature-importance/${encodeURIComponent(modelName)}`,
      {
        params: { top: 15 },
      }
    );

    return response.data;
  } catch (error) {
    if (error.response?.status === 404) {
      return null;
    }

    throw error;
  }
};

const fetchConfusionMatrix = async (modelName) => {
  try {
    const response = await api.get(
      `/model-confusion-matrix/${encodeURIComponent(modelName)}`
    );

    return response.data;
  } catch (error) {
    if (error.response?.status === 404) {
      return null;
    }

    throw error;
  }
};

// --------------------------------------------------
// REUSABLE COMPONENTS
// --------------------------------------------------

function SectionTitle({ title, description, children }) {
  return (
    <div className="mb-5">
      <h2 className="text-lg font-semibold text-white">
        {title}
      </h2>

      {description && (
        <p className="mt-1 text-sm text-slate-400">
          {description}
        </p>
      )}

      {children}
    </div>
  );
}

function MetricCard({
  label,
  value,
  color,
  percentage = true,
}) {
  const numericValue = Number(value);

  return (
    <div className={cardStyle}>
      <p className="text-sm text-slate-400">
        {label}
      </p>

      <h3
        className="mt-2 text-2xl font-bold"
        style={{ color }}
      >
        {Number.isFinite(numericValue)
          ? percentage
            ? `${(numericValue * 100).toFixed(2)}%`
            : numericValue.toLocaleString()
          : "N/A"}
      </h3>
    </div>
  );
}

function InfoCard({ title, value, description, color = "#38d6a5" }) {
  return (
    <div className="rounded-xl border border-[#243248] bg-[#080f1c] p-4">
      <p className="text-xs font-medium text-slate-400">
        {title}
      </p>

      <p
        className="mt-2 text-xl font-bold"
        style={{ color }}
      >
        {value}
      </p>

      <p className="mt-2 text-xs leading-relaxed text-slate-500">
        {description}
      </p>
    </div>
  );
}

// --------------------------------------------------
// CONFUSION MATRIX
// --------------------------------------------------

function ConfusionMatrix({ data, loading, error }) {
  if (loading) {
    return (
      <div className="py-12 text-center text-slate-400">
        Loading confusion matrix...
      </div>
    );
  }

  if (error) {
    return (
      <p className="py-8 text-center text-red-400">
        {error}
      </p>
    );
  }

  if (!data?.matrix || data.matrix.length < 2) {
    return (
      <p className="py-8 text-center text-slate-400">
        Confusion matrix not available.
      </p>
    );
  }

  const matrix = data.matrix;
  const labels = data.labels || ["Licit", "Illicit"];

  const cells = [
    {
      value: matrix[0][0],
      label: "True Negative",
      description: "Correctly identified licit",
      correct: true,
    },
    {
      value: matrix[0][1],
      label: "False Positive",
      description: "Licit classified as illicit",
      correct: false,
    },
    {
      value: matrix[1][0],
      label: "False Negative",
      description: "Illicit classified as licit",
      correct: false,
    },
    {
      value: matrix[1][1],
      label: "True Positive",
      description: "Correctly identified illicit",
      correct: true,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="overflow-x-auto">
        <div className="min-w-[320px]">
          <div className="mb-3 grid grid-cols-[90px_1fr_1fr] gap-2 text-center text-xs text-slate-400">
            <div />
            <div className="font-semibold">{labels[0]}</div>
            <div className="font-semibold">{labels[1]}</div>
          </div>

          {[0, 1].map((rowIndex) => (
            <div
              key={rowIndex}
              className="mb-2 grid grid-cols-[90px_1fr_1fr] gap-2"
            >
              <div className="flex items-center justify-center text-xs font-semibold text-slate-400">
                {labels[rowIndex]}
              </div>

              {cells
                .slice(rowIndex * 2, rowIndex * 2 + 2)
                .map((cell) => (
                  <div
                    key={cell.label}
                    className={`rounded-xl border p-4 text-center ${
                      cell.correct
                        ? "border-emerald-500/30 bg-emerald-500/10"
                        : "border-amber-500/30 bg-amber-500/10"
                    }`}
                  >
                    <p
                      className={`text-2xl font-bold ${
                        cell.correct
                          ? "text-emerald-400"
                          : "text-amber-400"
                      }`}
                    >
                      {Number(cell.value).toLocaleString()}
                    </p>

                    <p className="mt-1 text-xs text-slate-300">
                      {cell.label}
                    </p>
                  </div>
                ))}
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-4 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-sm bg-emerald-500" />
          Correct predictions
        </div>

        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-sm bg-amber-500" />
          Incorrect predictions
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cells.map((cell) => (
          <div
            key={cell.label}
            className="rounded-lg border border-[#243248] bg-[#080f1c] p-3"
          >
            <p className="text-xs text-slate-400">
              {cell.label}
            </p>

            <p className="mt-1 text-lg font-bold text-white">
              {Number(cell.value).toLocaleString()}
            </p>

            <p className="mt-1 text-xs text-slate-500">
              {cell.description}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

// --------------------------------------------------
// FEATURE IMPORTANCE
// --------------------------------------------------

function FeatureImportance({ data, loading, error }) {
  if (loading) {
    return (
      <div className="py-12 text-center text-slate-400">
        Loading feature importance...
      </div>
    );
  }

  if (error) {
    return (
      <p className="py-8 text-center text-red-400">
        {error}
      </p>
    );
  }

  if (!data?.features?.length) {
    return (
      <p className="py-8 text-center text-slate-400">
        Feature importance is not available for this model.
      </p>
    );
  }

  const chartData = [...data.features].sort(
    (a, b) => a.importance - b.importance
  );

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm text-slate-400">
          Method: {data.method}
        </p>

        <p className="mt-1 text-sm text-slate-400">
          Model: {data.model}
        </p>
      </div>

      <div className="h-[520px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{
              top: 5,
              right: 30,
              left: 20,
              bottom: 5,
            }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#243248"
            />

            <XAxis
              type="number"
              stroke="#94a3b8"
              tick={{ fontSize: 11 }}
            />

            <YAxis
              type="category"
              dataKey="feature"
              width={100}
              stroke="#94a3b8"
              tick={{ fontSize: 11 }}
            />

            <Tooltip
              formatter={(value, name) => [
                Number(value).toFixed(7),
                name === "importance" ? "Importance" : name,
              ]}
              contentStyle={{
                background: "#101b2b",
                border: "1px solid #243248",
                borderRadius: "8px",
              }}
            />

            <Legend />

            <Bar
              dataKey="importance"
              name="Permutation Importance"
              fill="#38d6a5"
              radius={[0, 5, 5, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[400px] text-left text-sm">
          <thead className="border-b border-[#243248] text-slate-400">
            <tr>
              <th className="p-3">Feature</th>
              <th className="p-3">Importance</th>
              <th className="p-3">Standard Deviation</th>
            </tr>
          </thead>

          <tbody>
            {data.features.map((item) => (
              <tr
                key={item.feature}
                className="border-b border-[#243248]/60 text-slate-300"
              >
                <td className="p-3 font-medium text-white">
                  {item.feature}
                </td>

                <td className="p-3">
                  {Number(item.importance).toFixed(7)}
                </td>

                <td className="p-3">
                  {Number(item.std).toFixed(7)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-xs leading-relaxed text-slate-500">
        Permutation importance measures how much model performance
        decreases when a feature is randomly shuffled. Higher values
        indicate greater importance for the model's predictions.
        This measure reflects model dependence, not causal influence.
      </p>
    </div>
  );
}

// --------------------------------------------------
// SCIENTIFIC INTERPRETATION
// --------------------------------------------------

function ScientificInterpretation({ models, bestModel }) {
  const dummyModel = models.find(
    (model) => model.name.toLowerCase() === "dummy"
  );

  const baselinePR = dummyModel?.pr_auc;

  const improvement =
    baselinePR !== undefined
      ? (bestModel.pr_auc - baselinePR) * 100
      : null;

  return (
    <div className={cardStyle}>
      <SectionTitle
        title="Scientific Interpretation"
        description="Interpretation of model performance and experimental results."
      />

      <div className="grid gap-4 md:grid-cols-2">
        <InfoCard
          title="PR-AUC Evaluation"
          value={`${(bestModel.pr_auc * 100).toFixed(2)}%`}
          description={`The ${bestModel.name} achieved the highest PR-AUC among the evaluated models. PR-AUC summarizes the precision-recall trade-off across classification thresholds.`}
        />

        <InfoCard
          title="Class Imbalance"
          value="Imbalanced dataset"
          color="#f5b942"
          description="The test set contains substantially more illicit than licit transactions. Accuracy alone is therefore insufficient to evaluate classifier performance."
        />

        <InfoCard
          title="Baseline Comparison"
          value={
            improvement !== null
              ? `${improvement >= 0 ? "+" : ""}${improvement.toFixed(2)} pp`
              : "Not available"
          }
          color="#638cff"
          description={
            baselinePR !== undefined
              ? `PR-AUC difference between the best model and Dummy baseline (${(baselinePR * 100).toFixed(2)}%). This comparison helps assess improvement over a simple reference model.`
              : "Dummy baseline metrics are not available in the API response."
          }
        />

        <InfoCard
          title="Model Generalization"
          value="Held-out test set"
          color="#a78bfa"
          description="Evaluation on the test set provides an estimate of performance on unseen transactions. Further validation on other time periods is necessary to assess robustness."
        />
      </div>

      <div className="mt-5 rounded-xl border border-[#38d6a5]/20 bg-[#38d6a5]/5 p-5">
        <h3 className="font-semibold text-[#38d6a5]">
          Research Conclusion
        </h3>

        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          The experimental results indicate that ensemble-based
          approaches can provide strong classification performance
          on the Elliptic Bitcoin Transaction Dataset. The
          HistGradientBoosting model achieved the highest PR-AUC
          among the evaluated models. However, the class imbalance
          and the performance of the Dummy baseline demonstrate
          the importance of considering multiple evaluation metrics.
          ROC-AUC, precision, recall, F1-score and confusion matrices
          provide complementary information about model behavior.
        </p>

        <p className="mt-3 text-sm leading-relaxed text-slate-400">
          Feature importance analysis provides additional
          interpretability by identifying the input variables
          most influential to model predictions. These results
          should not be interpreted as evidence of causal
          relationships between features and illicit activity.
        </p>
      </div>
    </div>
  );
}

// --------------------------------------------------
// MAIN PAGE
// --------------------------------------------------

export default function Models() {
  const [data, setData] = useState(null);
  const [selectedModel, setSelectedModel] = useState(null);

  const [confusionData, setConfusionData] = useState(null);
  const [matrixLoading, setMatrixLoading] = useState(false);
  const [matrixError, setMatrixError] = useState("");

  const [importanceData, setImportanceData] = useState(null);
  const [importanceLoading, setImportanceLoading] = useState(false);
  const [importanceError, setImportanceError] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ----------------------------------------------
  // LOAD MODEL METRICS
  // ----------------------------------------------

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const response = await api.get("/model-metrics");

        setData(response.data);

        if (response.data.models?.length > 0) {
          setSelectedModel(response.data.models[0]);
        }
      } catch (err) {
        console.error(err);
        setError("Unable to load model metrics.");
      } finally {
        setLoading(false);
      }
    };

    fetchMetrics();
  }, []);

  // ----------------------------------------------
  // LOAD CONFUSION MATRIX
  // ----------------------------------------------

  useEffect(() => {
    if (!selectedModel) return;

    let active = true;

    const loadMatrix = async () => {
      setMatrixLoading(true);
      setMatrixError("");
      setConfusionData(null);

      try {
        const result = await fetchConfusionMatrix(
          selectedModel.name
        );

        if (active) {
          setConfusionData(result);
        }
      } catch (err) {
        console.error(err);

        if (active) {
          setMatrixError("Unable to load confusion matrix.");
        }
      } finally {
        if (active) {
          setMatrixLoading(false);
        }
      }
    };

    loadMatrix();

    return () => {
      active = false;
    };
  }, [selectedModel]);

  // ----------------------------------------------
  // LOAD FEATURE IMPORTANCE
  // ----------------------------------------------

  useEffect(() => {
    if (!selectedModel) return;

    let active = true;

    const loadImportance = async () => {
      setImportanceLoading(true);
      setImportanceError("");
      setImportanceData(null);

      try {
        const result = await fetchFeatureImportance(
          selectedModel.name
        );

        if (active) {
          setImportanceData(result);
        }
      } catch (err) {
        console.error(err);

        if (active) {
          setImportanceError(
            "Unable to load feature importance."
          );
        }
      } finally {
        if (active) {
          setImportanceLoading(false);
        }
      }
    };

    loadImportance();

    return () => {
      active = false;
    };
  }, [selectedModel]);

  // ----------------------------------------------
  // LOADING AND ERROR STATES
  // ----------------------------------------------

  if (loading) {
    return (
      <div className="p-8 text-slate-400">
        Loading models...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-red-400">
        {error}
      </div>
    );
  }

  if (!data?.models?.length) {
    return (
      <div className="p-8 text-slate-400">
        No model metrics available.
      </div>
    );
  }

  // ----------------------------------------------
  // CALCULATIONS
  // ----------------------------------------------

  const bestModel = [...data.models].sort(
    (a, b) => b.pr_auc - a.pr_auc
  )[0];

  const chartData = data.models.map((model) => ({
    name: model.name,
    Accuracy: model.accuracy * 100,
    Precision: model.precision * 100,
    Recall: model.recall * 100,
    "F1-score": model.f1 * 100,
    "ROC-AUC": model.roc_auc * 100,
    "PR-AUC": model.pr_auc * 100,
  }));

  const bestMetricValues = Object.keys(metricLabels).reduce(
    (result, key) => {
      result[key] = Math.max(
        ...data.models.map((model) => Number(model[key] ?? 0))
      );

      return result;
    },
    {}
  );

  // ----------------------------------------------
  // RENDER
  // ----------------------------------------------

  return (
    <div className="space-y-6 p-6">

      {/* PAGE HEADER */}

      <div>
        <h1 className="text-2xl font-bold text-white">
          ML Models
        </h1>

        <p className="mt-1 text-sm text-slate-400">
          Machine learning performance and evaluation
        </p>
      </div>

      {/* BEST MODEL */}

      <div className="rounded-xl border border-[#38d6a5]/30 bg-gradient-to-r from-[#38d6a5]/10 to-[#101b2b] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#38d6a5]" />

              <p className="text-sm font-medium text-slate-400">
                Best Performing Model
              </p>
            </div>

            <h2 className="mt-3 text-3xl font-bold text-[#38d6a5]">
              {bestModel.name}
            </h2>

            <p className="mt-2 text-sm text-slate-300">
              Highest PR-AUC among evaluated models
            </p>
          </div>

          <div className="rounded-xl border border-[#38d6a5]/20 bg-[#080f1c]/70 p-5">
            <p className="text-xs text-slate-400">
              PR-AUC Score
            </p>

            <p className="mt-2 text-3xl font-bold text-white">
              {(bestModel.pr_auc * 100).toFixed(2)}%
            </p>

            <p className="mt-1 text-xs text-emerald-400">
              Average Precision
            </p>
          </div>
        </div>

        <div className="mt-5 border-t border-[#243248] pt-4">
          <p className="text-xs leading-relaxed text-slate-400">
            PR-AUC is particularly relevant when evaluating
            imbalanced classification problems. It summarizes
            the precision-recall relationship across different
            classification thresholds. Its value should also be
            compared with the positive-class prevalence and a
            baseline classifier.
          </p>
        </div>
      </div>

      {/* DATASET INFORMATION */}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <MetricCard
          label="Test Samples"
          value={data.test_samples}
          color="#ffffff"
          percentage={false}
        />

        <MetricCard
          label="Features"
          value={data.features}
          color="#638cff"
          percentage={false}
        />

        <div className={cardStyle}>
          <p className="text-sm text-slate-400">
            Dataset
          </p>

          <p className="mt-2 text-sm font-semibold text-white">
            Elliptic Bitcoin
          </p>

          <p className="text-xs text-slate-400">
            Transaction Dataset
          </p>
        </div>
      </div>

      {/* MODEL SELECTOR */}

      <div className={cardStyle}>
        <SectionTitle
          title="Model Evaluation"
          description="Select a model to inspect its evaluation metrics."
        />

        <div className="flex flex-wrap gap-2">
          {data.models.map((model) => (
            <button
              key={model.name}
              onClick={() => setSelectedModel(model)}
              className={`rounded-lg px-4 py-2 text-sm transition ${
                selectedModel?.name === model.name
                  ? "bg-[#38d6a5] font-semibold text-[#08121e]"
                  : "border border-[#243248] text-slate-300 hover:bg-[#243248]"
              }`}
            >
              {model.name}
            </button>
          ))}
        </div>

        {selectedModel && (
          <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3">
            {Object.entries(metricLabels).map(
              ([key, label], index) => (
                <MetricCard
                  key={key}
                  label={label}
                  value={selectedModel[key]}
                  color={COLORS[index]}
                />
              )
            )}
          </div>
        )}
      </div>

      {/* CONFUSION MATRIX */}

      <div className={cardStyle}>
        <SectionTitle
          title="Confusion Matrix"
          description="Actual vs predicted transaction classifications."
        >
          {selectedModel && (
            <p className="mt-2 text-sm font-semibold text-[#38d6a5]">
              Selected model: {selectedModel.name}
            </p>
          )}
        </SectionTitle>

        <ConfusionMatrix
          data={confusionData}
          loading={matrixLoading}
          error={matrixError}
        />
      </div>

      {/* FEATURE IMPORTANCE */}

      <div className={cardStyle}>
        <SectionTitle
          title="Explainable AI — Feature Importance"
          description="Top 15 features influencing model predictions."
        >
          {selectedModel && (
            <p className="mt-2 text-sm font-semibold text-[#38d6a5]">
              Selected model: {selectedModel.name}
            </p>
          )}
        </SectionTitle>

        <FeatureImportance
          data={importanceData}
          loading={importanceLoading}
          error={importanceError}
        />
      </div>

      {/* MODEL COMPARISON */}

      <div className={cardStyle}>
        <SectionTitle
          title="Model Performance Comparison"
          description="Comparison of all evaluation metrics across trained models."
        />

        <div className="h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{
                top: 10,
                right: 20,
                left: 0,
                bottom: 10,
              }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#243248"
              />

              <XAxis
                dataKey="name"
                stroke="#94a3b8"
                tick={{ fontSize: 11 }}
              />

              <YAxis
                domain={[0, 100]}
                stroke="#94a3b8"
                tickFormatter={(value) => `${value}%`}
              />

              <Tooltip
                formatter={(value) =>
                  `${Number(value).toFixed(2)}%`
                }
                contentStyle={{
                  background: "#101b2b",
                  border: "1px solid #243248",
                  borderRadius: "8px",
                }}
              />

              <Legend />

              <Bar dataKey="Accuracy" fill="#38d6a5" />
              <Bar dataKey="Precision" fill="#638cff" />
              <Bar dataKey="Recall" fill="#f5b942" />
              <Bar dataKey="F1-score" fill="#a78bfa" />
              <Bar dataKey="ROC-AUC" fill="#fb7185" />
              <Bar dataKey="PR-AUC" fill="#22d3ee" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* COMPLETE METRICS TABLE */}

      <div className={`${cardStyle} overflow-x-auto`}>
        <SectionTitle
          title="Complete Model Metrics"
          description="Best result for each metric is highlighted in green."
        />

        <table className="w-full min-w-[700px] text-left text-sm">
          <thead className="border-b border-[#243248] text-slate-400">
            <tr>
              <th className="p-3">Model</th>

              {Object.values(metricLabels).map((label) => (
                <th key={label} className="p-3">
                  {label}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {data.models.map((model) => (
              <tr
                key={model.name}
                className="border-b border-[#243248]/60 text-slate-300"
              >
                <td className="p-3 font-medium text-white">
                  {model.name}
                </td>

                {Object.keys(metricLabels).map((key) => {
                  const isBest =
                    Number(model[key]) === bestMetricValues[key];

                  return (
                    <td
                      key={key}
                      className={`p-3 ${
                        isBest
                          ? "font-bold text-[#38d6a5]"
                          : "text-slate-300"
                      }`}
                    >
                      {(Number(model[key]) * 100).toFixed(2)}%

                      {isBest && (
                        <span className="ml-1 text-[10px]">
                          ★
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>

        <p className="mt-4 text-xs text-slate-500">
          ★ Indicates the highest value for the respective metric.
        </p>
      </div>

      {/* SCIENTIFIC INTERPRETATION */}

      <ScientificInterpretation
        models={data.models}
        bestModel={bestModel}
      />

      {/* FOOTER */}

      <div className="border-t border-[#243248] pt-4">
        <p className="text-xs leading-relaxed text-slate-500">
          Metrics are based on the notebook's test evaluation.
          PR-AUC and ROC-AUC are ranking metrics and should not
          be interpreted as classification accuracy. The results
          are specific to the evaluated dataset and experimental
          setup.
        </p>
      </div>
    </div>
  );
}
