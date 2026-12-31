
import { useCallback, useEffect, useState } from "react";

import {
  Database,
  ShieldCheck,
  ShieldAlert,
  BrainCircuit,
  Activity,
  RefreshCw,
  Server,
  CheckCircle2,
  XCircle,
  Clock,
  TrendingUp,
  BarChart3,
  AlertCircle,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts";

import { getHealth, getModels } from "../services/api";
import api from "../services/api";

// --------------------------------------------------
// CONSTANTS
// --------------------------------------------------

const modelLabels = {
  dummy: "Dummy Classifier",
  histgradientboosting: "HistGradientBoosting",
  logistic_regression: "Logistic Regression",
  random_forest: "Random Forest",
  "Random Forest": "Random Forest",
  HistGradientBoosting: "HistGradientBoosting",
  "Logistic Regression": "Logistic Regression",
  "Dummy Classifier": "Dummy Classifier",
};

const COLORS = {
  licit: "#38d6a5",
  illicit: "#f87171",
  blue: "#638cff",
  purple: "#a78bfa",
};

const tooltipStyle = {
  background: "#101b2b",
  border: "1px solid #243248",
  borderRadius: "10px",
  color: "#e5edf7",
};

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

function formatDate(value) {
  if (!value) return "N/A";

  const normalized =
    typeof value === "string" && !value.includes("T")
      ? value.replace(" ", "T")
      : value;

  const date = new Date(normalized);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString();
}

function formatProbability(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) return "N/A";

  return `${(number * 100).toFixed(2)}%`;
}

function formatNumber(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) return "0";

  return number.toLocaleString();
}

// --------------------------------------------------
// STAT CARD
// --------------------------------------------------

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  color,
  bg,
}) {
  return (
    <div className="min-w-0 rounded-2xl border border-[#243248] bg-[#101b2b] p-5 transition duration-200 hover:-translate-y-1 hover:border-slate-600">
      <div className="flex items-center justify-between gap-3">
        <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${bg} ${color}`}>
          <Icon size={22} />
        </div>

        <Activity
          size={17}
          className="shrink-0 text-slate-600"
        />
      </div>

      <h2 className="mt-5 break-words text-2xl font-bold text-white sm:text-3xl">
        {value}
      </h2>

      <p className="mt-1 text-sm text-slate-400">
        {title}
      </p>

      <p className="mt-3 text-xs leading-relaxed text-slate-500">
        {description}
      </p>
    </div>
  );
}

// --------------------------------------------------
// CLASSIFICATION BADGE
// --------------------------------------------------

function ClassificationBadge({ classification }) {
  const illicit =
    String(classification || "").toLowerCase() === "illicit";

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-[10px] font-semibold uppercase ${
        illicit
          ? "border-red-500/30 bg-red-500/10 text-red-400"
          : "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
      }`}
    >
      {illicit ? (
        <ShieldAlert size={12} />
      ) : (
        <ShieldCheck size={12} />
      )}

      {classification || "Unknown"}
    </span>
  );
}

// --------------------------------------------------
// SECTION TITLE
// --------------------------------------------------

function SectionTitle({
  icon: Icon,
  title,
  description,
  color = "text-emerald-400",
}) {
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-2">
        <Icon
          size={19}
          className={`shrink-0 ${color}`}
        />

        <h3 className="font-semibold text-white">
          {title}
        </h3>
      </div>

      {description && (
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          {description}
        </p>
      )}
    </div>
  );
}

// --------------------------------------------------
// EMPTY STATE
// --------------------------------------------------

function EmptyState({ message, description }) {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-[#0b1422] px-4 py-8 text-center">
      <Database
        className="mb-3 text-slate-600"
        size={34}
      />

      <p className="text-sm font-medium text-slate-300">
        {message}
      </p>

      {description && (
        <p className="mt-2 max-w-sm text-xs leading-relaxed text-slate-500">
          {description}
        </p>
      )}
    </div>
  );
}

// --------------------------------------------------
// LOADING STATE
// --------------------------------------------------

function LoadingState({ message = "Loading data..." }) {
  return (
    <div className="flex min-h-[220px] items-center justify-center text-sm text-slate-400">
      <RefreshCw
        size={18}
        className="mr-2 animate-spin text-emerald-400"
      />

      {message}
    </div>
  );
}

// --------------------------------------------------
// MAIN DASHBOARD
// --------------------------------------------------

export default function Dashboard() {
  const [health, setHealth] = useState(null);
  const [models, setModels] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [history, setHistory] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");
  const [modelError, setModelError] = useState("");
  const [analyticsError, setAnalyticsError] = useState("");
  const [historyError, setHistoryError] = useState("");

  // ----------------------------------------------
  // FETCH DASHBOARD DATA
  // ----------------------------------------------

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);

    setError("");
    setModelError("");
    setAnalyticsError("");
    setHistoryError("");

    const results = await Promise.allSettled([
      getHealth(),
      getModels(),
      api.get("/analytics"),
      api.get("/history", {
        params: {
          limit: 8,
        },
      }),
    ]);

    // Health
    if (results[0].status === "fulfilled") {
      setHealth(results[0].value);
    } else {
      setHealth(null);

      setError(
        results[0].reason?.response?.data?.detail ||
          "Unable to connect to the backend API."
      );
    }

    // Models
    if (results[1].status === "fulfilled") {
      setModels(results[1].value?.models || []);
    } else {
      setModels([]);

      setModelError(
        "Unable to retrieve available machine learning models."
      );
    }

    // Analytics
    if (results[2].status === "fulfilled") {
      setAnalytics(results[2].value.data);
    } else {
      setAnalytics(null);

      setAnalyticsError(
        "Unable to load transaction analytics."
      );
    }

    // Recent History
    if (results[3].status === "fulfilled") {
      setHistory(
        results[3].value.data?.history || []
      );
    } else {
      setHistory([]);

      setHistoryError(
        "Unable to load recent transaction activity."
      );
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // ----------------------------------------------
  // API STATUS
  // ----------------------------------------------

  const isOnline = health?.status === "healthy";

  const loadedModels = health?.models_loaded || [];

  // ----------------------------------------------
  // ANALYTICS SUMMARY
  // ----------------------------------------------

  const summary = analytics?.summary || {};

  const totalTransactions = Number(summary.total || 0);
  const licitTransactions = Number(summary.licit || 0);
  const illicitTransactions = Number(summary.illicit || 0);

  const averageIllicitProbability =
    Number(summary.avg_illicit_probability || 0);

  // This is the share of illicit predictions,
  // not a model's actual detection/recall rate.
  const illicitPredictionShare =
    totalTransactions > 0
      ? (illicitTransactions / totalTransactions) * 100
      : 0;

  const licitPercentage =
    totalTransactions > 0
      ? (licitTransactions / totalTransactions) * 100
      : 0;

  // ----------------------------------------------
  // CHART DATA
  // ----------------------------------------------

  const distributionData = [
    {
      name: "Licit",
      value: licitTransactions,
      color: COLORS.licit,
    },
    {
      name: "Illicit",
      value: illicitTransactions,
      color: COLORS.illicit,
    },
  ];

  const timelineData = (
    analytics?.timeline || []
  ).map((item) => ({
    date: item.date,
    Licit: Number(item.licit || 0),
    Illicit: Number(item.illicit || 0),
  }));

  const modelData = (
    analytics?.by_model || []
  ).map((item) => ({
    model: modelLabels[item.model] || item.model,
    total: Number(item.total || 0),
    licit: Number(item.licit || 0),
    illicit: Number(item.illicit || 0),
  }));

  // ----------------------------------------------
  // KPI DATA
  // ----------------------------------------------

  const stats = [
    {
      title: "Total Transactions",
      value: loading ? "..." : formatNumber(totalTransactions),
      description: "Recorded analyses in application history",
      icon: Database,
      color: "text-blue-400",
      bg: "bg-blue-500/10",
    },
    {
      title: "Licit Transactions",
      value: loading ? "..." : formatNumber(licitTransactions),
      description: "Transactions classified as licit",
      icon: ShieldCheck,
      color: "text-emerald-400",
      bg: "bg-emerald-500/10",
    },
    {
      title: "Illicit Transactions",
      value: loading ? "..." : formatNumber(illicitTransactions),
      description: "Transactions classified as illicit",
      icon: ShieldAlert,
      color: "text-red-400",
      bg: "bg-red-500/10",
    },
    {
      title: "Illicit Prediction Share",
      value: loading
        ? "..."
        : `${illicitPredictionShare.toFixed(2)}%`,
      description: "Share of illicit predictions in recorded analyses",
      icon: TrendingUp,
      color: "text-purple-400",
      bg: "bg-purple-500/10",
    },
  ];

  // ----------------------------------------------
  // RENDER
  // ----------------------------------------------

  return (
    <div className="min-w-0 space-y-6 text-slate-100 sm:space-y-8">

      {/* HEADER */}

      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">

        <div className="min-w-0">
          <p className="text-xs font-bold tracking-[2px] text-emerald-400">
            OVERVIEW
          </p>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Security Dashboard
          </h1>

          <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-400">
            Monitor blockchain transactions and detect suspicious activity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">

          <div
            className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
              loading
                ? "border-blue-900 bg-blue-950/30 text-blue-400"
                : isOnline
                  ? "border-emerald-900 bg-emerald-950/40 text-emerald-400"
                  : "border-red-900 bg-red-950/40 text-red-400"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                loading
                  ? "animate-pulse bg-blue-400"
                  : isOnline
                    ? "bg-emerald-400"
                    : "bg-red-400"
              }`}
            />

            {loading
              ? "Checking API..."
              : isOnline
                ? "API Online"
                : "API Offline"}
          </div>

          <button
            onClick={fetchDashboardData}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-lg border border-[#243248] bg-[#101b2b] px-4 py-2.5 text-xs text-slate-300 transition hover:border-emerald-500 hover:text-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              size={14}
              className={loading ? "animate-spin" : ""}
            />

            Refresh
          </button>

        </div>
      </div>

      {/* API ERROR */}

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-900/70 bg-red-950/30 p-4 text-sm text-red-400">

          <XCircle
            size={20}
            className="mt-0.5 shrink-0"
          />

          <div className="min-w-0">
            <p className="font-semibold">
              Backend connection failed
            </p>

            <p className="mt-1 break-words text-xs text-red-300/80">
              {error}
            </p>
          </div>

        </div>
      )}

      {/* DATA WARNINGS */}

      {(modelError || analyticsError || historyError) && (
        <div className="space-y-2">

          {modelError && (
            <div className="flex items-center gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-amber-400">
              <AlertCircle size={18} className="shrink-0" />
              <p className="text-xs">{modelError}</p>
            </div>
          )}

          {analyticsError && (
            <div className="flex items-center gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-amber-400">
              <AlertCircle size={18} className="shrink-0" />
              <p className="text-xs">{analyticsError}</p>
            </div>
          )}

          {historyError && (
            <div className="flex items-center gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-amber-400">
              <AlertCircle size={18} className="shrink-0" />
              <p className="text-xs">{historyError}</p>
            </div>
          )}

        </div>
      )}

      {/* KPI CARDS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {stats.map((stat) => (
          <StatCard
            key={stat.title}
            {...stat}
          />
        ))}

      </div>

      {/* MONITORING AND ML ENGINE */}

      <div className="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-3">

        {/* TRANSACTION DISTRIBUTION */}

        <section className="min-w-0 overflow-hidden rounded-2xl border border-[#243248] bg-[#101b2b] p-4 sm:p-6 xl:col-span-2">

          <SectionTitle
            icon={Activity}
            title="Transaction Monitoring"
            description="Distribution of licit and illicit predictions"
            color="text-blue-400"
          />

          {loading ? (
            <LoadingState message="Loading transaction analytics..." />
          ) : analyticsError ? (
            <EmptyState
              message="Analytics unavailable"
              description="Check the backend connection and refresh the dashboard."
            />
          ) : totalTransactions > 0 ? (
            <div className="mt-5 grid min-w-0 grid-cols-1 gap-5 md:grid-cols-2">

              {/* PIE CHART */}

              <div className="h-64 min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={distributionData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="46%"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={4}
                    >
                      {distributionData.map((item) => (
                        <Cell
                          key={item.name}
                          fill={item.color}
                        />
                      ))}
                    </Pie>

                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(value) => [
                        formatNumber(value),
                        "Transactions",
                      ]}
                    />

                    <Legend
                      verticalAlign="bottom"
                      formatter={(value) => (
                        <span className="text-xs text-slate-400">
                          {value}
                        </span>
                      )}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* DISTRIBUTION DETAILS */}

              <div className="flex min-w-0 flex-col justify-center gap-4">

                <div className="rounded-xl bg-[#080f1c] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm text-slate-400">
                      Licit
                    </span>

                    <span className="text-sm font-semibold text-emerald-400">
                      {formatNumber(licitTransactions)}
                    </span>
                  </div>

                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#243248]">
                    <div
                      className="h-full rounded-full bg-emerald-400 transition-all"
                      style={{
                        width: `${licitPercentage}%`,
                      }}
                    />
                  </div>

                  <p className="mt-2 text-right text-xs text-slate-500">
                    {licitPercentage.toFixed(2)}%
                  </p>
                </div>

                <div className="rounded-xl bg-[#080f1c] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm text-slate-400">
                      Illicit
                    </span>

                    <span className="text-sm font-semibold text-red-400">
                      {formatNumber(illicitTransactions)}
                    </span>
                  </div>

                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#243248]">
                    <div
                      className="h-full rounded-full bg-red-400 transition-all"
                      style={{
                        width: `${illicitPredictionShare}%`,
                      }}
                    />
                  </div>

                  <p className="mt-2 text-right text-xs text-slate-500">
                    {illicitPredictionShare.toFixed(2)}%
                  </p>
                </div>

                <div className="rounded-xl border border-[#243248] p-4">
                  <p className="text-xs text-slate-500">
                    Average Illicit Probability
                  </p>

                  <p className="mt-2 text-2xl font-bold text-purple-400">
                    {formatProbability(averageIllicitProbability)}
                  </p>
                </div>

              </div>

            </div>
          ) : (
            <div className="mt-5">
              <EmptyState
                message="No transaction analytics available"
                description="Analyze transactions to populate this dashboard."
              />
            </div>
          )}

        </section>

        {/* ML ENGINE */}

        <section className="min-w-0 rounded-2xl border border-[#243248] bg-[#101b2b] p-4 sm:p-6">

          <SectionTitle
            icon={BrainCircuit}
            title="ML Engine"
            description="Models available in the backend"
            color="text-purple-400"
          />

          <div className="mt-5 space-y-5">

            {loading ? (
              <LoadingState message="Loading models..." />
            ) : modelError ? (
              <EmptyState
                message="Models unavailable"
                description="Unable to retrieve model information."
              />
            ) : models.length > 0 ? (
              models.map((model) => {
                const loaded = loadedModels.includes(model);

                return (
                  <div
                    key={model}
                    className="flex min-w-0 items-center gap-3"
                  >
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        loaded
                          ? "bg-emerald-400"
                          : "bg-red-400"
                      }`}
                    />

                    <div className="min-w-0 flex-1">
                      <p className="break-words text-xs font-medium text-slate-200">
                        {modelLabels[model] || model}
                      </p>

                      <p className="mt-1 text-[10px] text-slate-500">
                        {loaded
                          ? "Loaded successfully"
                          : "Not loaded"}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 text-[10px] ${
                        loaded
                          ? "text-emerald-400"
                          : "text-red-400"
                      }`}
                    >
                      {loaded ? "Ready" : "Unavailable"}
                    </span>
                  </div>
                );
              })
            ) : (
              <EmptyState
                message="No models available"
                description="No machine learning models were returned by the API."
              />
            )}

          </div>

          <div className="mt-7 flex items-center gap-2 border-t border-slate-800 pt-5 text-xs">

            {loading ? (
              <>
                <RefreshCw
                  size={15}
                  className="animate-spin text-blue-400"
                />

                <span className="text-slate-400">
                  Checking backend status
                </span>
              </>
            ) : isOnline ? (
              <>
                <CheckCircle2
                  size={15}
                  className="text-emerald-400"
                />

                <span className="text-emerald-400">
                  Backend operational
                </span>
              </>
            ) : (
              <>
                <XCircle
                  size={15}
                  className="text-red-400"
                />

                <span className="text-red-400">
                  Backend unavailable
                </span>
              </>
            )}

          </div>

        </section>

      </div>

      {/* TRANSACTION TIMELINE */}

      <section className="min-w-0 overflow-hidden rounded-2xl border border-[#243248] bg-[#101b2b] p-4 sm:p-6">

        <SectionTitle
          icon={BarChart3}
          title="Transaction Timeline"
          description="Daily distribution of transaction predictions"
          color="text-blue-400"
        />

        {loading ? (
          <LoadingState message="Loading timeline..." />
        ) : analyticsError ? (
          <EmptyState
            message="Timeline unavailable"
            description="Transaction timeline data could not be retrieved."
          />
        ) : timelineData.length > 0 ? (
          <div className="mt-6 h-72 min-w-0">

            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={timelineData}
                margin={{
                  top: 10,
                  right: 5,
                  left: -15,
                  bottom: 5,
                }}
              >

                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#243248"
                />

                <XAxis
                  dataKey="date"
                  stroke="#94a3b8"
                  tick={{ fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={20}
                />

                <YAxis
                  stroke="#94a3b8"
                  tick={{ fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                  width={45}
                />

                <Tooltip
                  contentStyle={tooltipStyle}
                  labelStyle={{ color: "#e5edf7" }}
                />

                <Legend
                  wrapperStyle={{
                    fontSize: "11px",
                  }}
                />

                <Bar
                  dataKey="Licit"
                  stackId="a"
                  fill={COLORS.licit}
                />

                <Bar
                  dataKey="Illicit"
                  stackId="a"
                  fill={COLORS.illicit}
                  radius={[4, 4, 0, 0]}
                />

              </BarChart>
            </ResponsiveContainer>

          </div>
        ) : (
          <div className="mt-5">
            <EmptyState
              message="No timeline data available"
              description="Daily transaction activity will appear here after analyses are recorded."
            />
          </div>
        )}

      </section>

      {/* MODEL ACTIVITY */}

      <section className="min-w-0 overflow-hidden rounded-2xl border border-[#243248] bg-[#101b2b] p-4 sm:p-6">

        <SectionTitle
          icon={BrainCircuit}
          title="Model Activity"
          description="Transaction predictions grouped by machine learning model"
          color="text-purple-400"
        />

        {loading ? (
          <LoadingState message="Loading model activity..." />
        ) : analyticsError ? (
          <EmptyState
            message="Model activity unavailable"
            description="Model activity data could not be retrieved."
          />
        ) : modelData.length > 0 ? (
          <div className="mt-6 overflow-x-auto">

            <table className="w-full min-w-[480px] text-left text-sm">

              <thead className="border-b border-[#243248] text-xs text-slate-500">
                <tr>
                  <th className="px-3 py-3">Model</th>
                  <th className="px-3 py-3">Total</th>
                  <th className="px-3 py-3">Licit</th>
                  <th className="px-3 py-3">Illicit</th>
                </tr>
              </thead>

              <tbody>
                {modelData.map((item) => (
                  <tr
                    key={item.model}
                    className="border-b border-[#243248]/60 transition hover:bg-[#080f1c]/50"
                  >
                    <td className="px-3 py-4 font-medium text-white">
                      {item.model}
                    </td>

                    <td className="px-3 py-4 text-slate-300">
                      {formatNumber(item.total)}
                    </td>

                    <td className="px-3 py-4 text-emerald-400">
                      {formatNumber(item.licit)}
                    </td>

                    <td className="px-3 py-4 text-red-400">
                      {formatNumber(item.illicit)}
                    </td>
                  </tr>
                ))}
              </tbody>

            </table>

          </div>
        ) : (
          <div className="mt-5">
            <EmptyState
              message="No model activity available"
              description="Model statistics will appear here after transactions are analyzed."
            />
          </div>
        )}

      </section>

      {/* RECENT ACTIVITY */}

      <section className="min-w-0 overflow-hidden rounded-2xl border border-[#243248] bg-[#101b2b] p-4 sm:p-6">

        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">

          <SectionTitle
            icon={Clock}
            title="Recent Activity"
            description="Latest transaction predictions"
            color="text-emerald-400"
          />

          <span className="w-fit rounded-lg border border-[#243248] bg-[#080f1c] px-3 py-2 text-[10px] text-slate-400">
            Latest 8
          </span>

        </div>

        {loading ? (
          <LoadingState message="Loading recent activity..." />
        ) : historyError ? (
          <EmptyState
            message="Recent activity unavailable"
            description="Transaction history could not be retrieved."
          />
        ) : history.length > 0 ? (
          <div className="mt-6 overflow-x-auto">

            <table className="w-full min-w-[680px] text-left text-sm">

              <thead className="border-b border-[#243248] text-xs text-slate-500">
                <tr>
                  <th className="px-3 py-3">Transaction ID</th>
                  <th className="px-3 py-3">Classification</th>
                  <th className="px-3 py-3">Illicit Probability</th>
                  <th className="px-3 py-3">Model</th>
                  <th className="px-3 py-3">Date</th>
                </tr>
              </thead>

              <tbody>
                {history.map((item, index) => (
                  <tr
                    key={item.id ?? item.tx_id ?? index}
                    className="border-b border-[#243248]/60 transition hover:bg-[#080f1c]/50"
                  >

                    <td className="px-3 py-4 font-mono text-xs text-slate-300">
                      {item.tx_id || "N/A"}
                    </td>

                    <td className="px-3 py-4">
                      <ClassificationBadge
                        classification={item.classification}
                      />
                    </td>

                    <td className="px-3 py-4 font-medium text-slate-300">
                      {formatProbability(item.probability_illicit)}
                    </td>

                    <td className="px-3 py-4 text-xs text-slate-400">
                      {modelLabels[item.model] || item.model || "N/A"}
                    </td>

                    <td className="whitespace-nowrap px-3 py-4 text-xs text-slate-500">
                      {formatDate(item.created_at)}
                    </td>

                  </tr>
                ))}
              </tbody>

            </table>

          </div>
        ) : (
          <div className="mt-5">
            <EmptyState
              message="No prediction history yet"
              description="Your analyzed transactions will appear here."
            />
          </div>
        )}

      </section>

      {/* FOOTER */}

      <div className="flex flex-col justify-between gap-3 border-t border-[#243248] pt-5 text-xs text-slate-500 sm:flex-row sm:items-center">

        <div className="flex items-center gap-2">
          <Activity
            size={14}
            className="text-emerald-400"
          />

          BlockGuard Blockchain Security Platform
        </div>

        <div className="flex items-center gap-2">
          <Server size={14} />
          FastAPI Backend
        </div>

      </div>

    </div>
  );
}
