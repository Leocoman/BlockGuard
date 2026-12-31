

import { useCallback, useEffect, useState } from "react";

import {
  Database,
  ShieldCheck,
  ShieldAlert,
  BrainCircuit,
  Activity,
  ArrowUpRight,
  RefreshCw,
  Server,
  CheckCircle2,
  XCircle,
  Clock,
} from "lucide-react";

import { getHealth, getModels } from "../services/api";

const modelLabels = {
  dummy: "Dummy Classifier",
  histgradientboosting: "HistGradientBoosting",
  logistic_regression: "Logistic Regression",
  random_forest: "Random Forest",
};

export default function Dashboard() {
  const [health, setHealth] = useState(null);
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [healthData, modelsData] = await Promise.all([
        getHealth(),
        getModels(),
      ]);

      setHealth(healthData);
      setModels(modelsData.models || []);
    } catch (err) {
      setHealth(null);
      setModels([]);

      setError(
        err.response?.data?.detail ||
        "Unable to connect to the backend API."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const isOnline = health?.status === "healthy";

  const stats = [
    {
      title: "API Status",
      value: loading ? "..." : isOnline ? "Online" : "Offline",
      description: "FastAPI backend connection",
      icon: Server,
      color: isOnline ? "text-emerald-400" : "text-red-400",
      bg: isOnline ? "bg-emerald-500/10" : "bg-red-500/10",
    },
    {
      title: "Available ML Models",
      value: loading ? "..." : String(models.length),
      description: "Models returned by the API",
      icon: BrainCircuit,
      color: "text-purple-400",
      bg: "bg-purple-500/10",
    },
    {
      title: "Loaded ML Models",
      value: loading
        ? "..."
        : String(health?.models_loaded?.length || 0),
      description: "Models successfully loaded",
      icon: ShieldCheck,
      color: "text-emerald-400",
      bg: "bg-emerald-500/10",
    },
    {
      title: "Transaction Analysis",
      value: "Ready",
      description: "Prediction endpoint available",
      icon: Activity,
      color: "text-blue-400",
      bg: "bg-blue-500/10",
    },
  ];

  return (
    <div className="space-y-8">

      
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-bold tracking-[2px] text-emerald-400">
            OVERVIEW
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight text-white">
            Security Dashboard
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Monitor blockchain transactions and detect suspicious activity.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div
            className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-xs ${
              isOnline
                ? "border-emerald-900 bg-emerald-950/40 text-emerald-400"
                : "border-red-900 bg-red-950/40 text-red-400"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isOnline ? "bg-emerald-400" : "bg-red-400"
              }`}
            />
            {loading ? "Checking API..." : isOnline ? "API Online" : "API Offline"}
          </div>

          <button
            onClick={fetchDashboardData}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-[#243248] bg-[#101b2b] px-4 py-2 text-xs text-slate-300 transition hover:border-emerald-500 hover:text-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              size={14}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>
      </div>

   
      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-900/70 bg-red-950/30 p-4 text-sm text-red-400">
          <XCircle size={20} />
          <div>
            <p className="font-semibold">Backend connection failed</p>
            <p className="mt-1 text-xs text-red-300/80">{error}</p>
          </div>
        </div>
      )}

   
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.title}
              className="rounded-2xl border border-[#243248] bg-[#101b2b] p-5 transition hover:-translate-y-1 hover:border-slate-600"
            >
              <div className="flex items-center justify-between">
                <div
                  className={`grid h-11 w-11 place-items-center rounded-xl ${stat.bg} ${stat.color}`}
                >
                  <Icon size={22} />
                </div>

                <Activity size={17} className="text-slate-600" />
              </div>

              <h2 className="mt-6 text-3xl font-bold text-white">
                {stat.value}
              </h2>

              <p className="mt-1 text-sm text-slate-400">
                {stat.title}
              </p>

              <p className="mt-3 text-[11px] text-slate-500">
                {stat.description}
              </p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">

      
        <section className="rounded-2xl border border-[#243248] bg-[#101b2b] p-6 xl:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-white">
                Transaction Monitoring
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Blockchain analysis overview
              </p>
            </div>

            <Activity className="text-blue-400" size={22} />
          </div>

          <div className="mt-8 flex h-56 items-center justify-center rounded-xl border border-dashed border-slate-700 bg-[#0b1422]">
            <div className="text-center">
              <Database
                className="mx-auto mb-3 text-slate-600"
                size={35}
              />

              <p className="text-sm text-slate-400">
                No transaction analytics available
              </p>

              <p className="mt-1 text-xs text-slate-600">
                Dataset integration will be implemented next.
              </p>
            </div>
          </div>
        </section>

   
        <section className="rounded-2xl border border-[#243248] bg-[#101b2b] p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-white">
                ML Engine
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Models available in the backend
              </p>
            </div>

            <BrainCircuit className="text-purple-400" size={22} />
          </div>

          <div className="mt-5 space-y-5">
            {loading ? (
              <div className="flex items-center gap-2 py-6 text-sm text-slate-400">
                <RefreshCw size={16} className="animate-spin" />
                Loading models...
              </div>
            ) : models.length > 0 ? (
              models.map((model) => {
                const loaded = health?.models_loaded?.includes(model);

                return (
                  <div key={model} className="flex items-center gap-3">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        loaded ? "bg-emerald-400" : "bg-red-400"
                      }`}
                    />

                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-slate-200">
                        {modelLabels[model] || model}
                      </p>

                      <p className="mt-1 text-[10px] text-slate-500">
                        {loaded ? "Loaded successfully" : "Not loaded"}
                      </p>
                    </div>

                    <span
                      className={`text-[10px] ${
                        loaded ? "text-emerald-400" : "text-red-400"
                      }`}
                    >
                      {loaded ? "Ready" : "Unavailable"}
                    </span>
                  </div>
                );
              })
            ) : (
              <div className="py-6 text-center text-xs text-slate-500">
                No models available.
              </div>
            )}
          </div>

          <div className="mt-7 flex items-center gap-2 border-t border-slate-800 pt-5 text-[11px]">
            {isOnline ? (
              <>
                <CheckCircle2 size={15} className="text-emerald-400" />
                <span className="text-emerald-400">
                  Backend operational
                </span>
              </>
            ) : (
              <>
                <XCircle size={15} className="text-red-400" />
                <span className="text-red-400">
                  Backend unavailable
                </span>
              </>
            )}
          </div>
        </section>
      </div>

     
      <section className="rounded-2xl border border-[#243248] bg-[#101b2b] p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-white">
              Recent Activity
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              Transaction prediction history
            </p>
          </div>

          <button
            disabled
            className="flex cursor-not-allowed items-center gap-2 text-xs text-slate-500"
          >
            View all <ArrowUpRight size={15} />
          </button>
        </div>

        <div className="mt-6 rounded-xl border border-dashed border-slate-700 p-8 text-center">
          <Clock
            className="mx-auto mb-3 text-slate-600"
            size={30}
          />

          <p className="text-sm text-slate-400">
            No prediction history yet
          </p>

          <p className="mt-1 text-xs text-slate-600">
            Your analyzed transactions will appear here.
          </p>
        </div>
      </section>

    </div> 





   

  );
}
