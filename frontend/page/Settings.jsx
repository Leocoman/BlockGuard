
import { useEffect, useState } from "react";
import {
  Settings as SettingsIcon,
  Server,
  ShieldCheck,
  SlidersHorizontal,
  RefreshCw,
  Save,
  CheckCircle2,
  XCircle,
  Info,
} from "lucide-react";

import api from "../services/api";

const DEFAULT_SETTINGS = {
  threshold: 0.5,
  defaultModel: "HistGradientBoosting",
  pageSize: 10,
};

export default function Settings() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [connection, setConnection] = useState("checking");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [lastChecked, setLastChecked] = useState(null);

  const apiUrl =
    import.meta.env.VITE_API_URL || "http://127.0.0.1:8004";

  useEffect(() => {
    const storedSettings = localStorage.getItem("blockguard_settings");

    if (storedSettings) {
      try {
        setSettings({
          ...DEFAULT_SETTINGS,
          ...JSON.parse(storedSettings),
        });
      } catch {
        localStorage.removeItem("blockguard_settings");
      }
    }

    checkConnection();
  }, []);

  const checkConnection = async () => {
    setConnection("checking");

    try {
      await api.get("/health");
      setConnection("connected");
    } catch (error) {
      setConnection("disconnected");
    }

    setLastChecked(new Date());
  };

  const updateSetting = (key, value) => {
    setSettings((previous) => ({
      ...previous,
      [key]: value,
    }));

    setSaved(false);
  };

  const saveSettings = () => {
    setSaving(true);

    try {
      localStorage.setItem(
        "blockguard_settings",
        JSON.stringify(settings)
      );

      setSaved(true);
    } catch (error) {
      console.error("Error saving settings:", error);
      setSaved(false);
    }

    setSaving(false);
  };

  const resetSettings = () => {
    setSettings(DEFAULT_SETTINGS);
    localStorage.setItem(
      "blockguard_settings",
      JSON.stringify(DEFAULT_SETTINGS)
    );
    setSaved(true);
  };

  const formatTime = (date) => {
    if (!date) return "Not checked";

    return date.toLocaleTimeString();
  };

  const inputClass =
    "w-full rounded-xl border border-[#243248] bg-[#0b1524] px-4 py-3 text-sm text-white outline-none transition focus:border-[#38d6a5]";

  return (
    <div className="space-y-8 text-white">

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-[#38d6a5]">
            <SettingsIcon size={18} />
            <span className="text-xs font-bold uppercase tracking-[0.2em]">
              System Configuration
            </span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight">
            Settings
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Manage application preferences and system configuration.
          </p>
        </div>

        <button
          onClick={saveSettings}
          disabled={saving}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#38d6a5] px-5 py-3 text-sm font-bold text-[#07131d] transition hover:bg-[#58e5ba] disabled:opacity-50"
        >
          <Save size={17} />
          {saving ? "Saving..." : "Save Settings"}
        </button>
      </div>

      {saved && (
        <div className="flex items-center gap-2 rounded-xl border border-[#38d6a5]/30 bg-[#38d6a5]/10 p-4 text-sm text-[#38d6a5]">
          <CheckCircle2 size={18} />
          Settings saved successfully.
        </div>
      )}

      {/* Backend status */}
      <section className="rounded-2xl border border-[#243248] bg-[#101b2b] p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-[#38d6a5]/10 p-3 text-[#38d6a5]">
            <Server size={21} />
          </div>

          <div>
            <h2 className="font-semibold">Backend Connection</h2>
            <p className="text-xs text-slate-400">
              API server connectivity and status
            </p>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2">

          <div className="rounded-xl border border-[#243248] bg-[#0b1524] p-4">
            <p className="mb-2 text-xs text-slate-500">
              API Endpoint
            </p>

            <p className="break-all text-sm font-medium text-slate-200">
              {apiUrl}
            </p>
          </div>

          <div className="rounded-xl border border-[#243248] bg-[#0b1524] p-4">
            <p className="mb-2 text-xs text-slate-500">
              Connection Status
            </p>

            <div className="flex items-center justify-between gap-3">
              {connection === "connected" && (
                <span className="flex items-center gap-2 text-sm font-semibold text-[#38d6a5]">
                  <CheckCircle2 size={17} />
                  Connected
                </span>
              )}

              {connection === "disconnected" && (
                <span className="flex items-center gap-2 text-sm font-semibold text-red-400">
                  <XCircle size={17} />
                  Disconnected
                </span>
              )}

              {connection === "checking" && (
                <span className="text-sm text-amber-400">
                  Checking...
                </span>
              )}

              <button
                onClick={checkConnection}
                className="rounded-lg border border-[#243248] p-2 text-slate-400 transition hover:border-[#38d6a5] hover:text-[#38d6a5]"
                title="Check connection"
              >
                <RefreshCw size={16} />
              </button>
            </div>

            <p className="mt-3 text-xs text-slate-500">
              Last checked: {formatTime(lastChecked)}
            </p>
          </div>
        </div>
      </section>

      {/* Prediction settings */}
      <section className="rounded-2xl border border-[#243248] bg-[#101b2b] p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
            <SlidersHorizontal size={21} />
          </div>

          <div>
            <h2 className="font-semibold">Prediction Preferences</h2>
            <p className="text-xs text-slate-400">
              Default parameters for transaction analysis
            </p>
          </div>
        </div>

        <div className="space-y-7">

          {/* Threshold */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <label className="text-sm font-medium text-slate-200">
                Default Classification Threshold
              </label>

              <span className="rounded-lg bg-[#38d6a5]/10 px-3 py-1 text-sm font-bold text-[#38d6a5]">
                {(settings.threshold * 100).toFixed(0)}%
              </span>
            </div>

            <input
              type="range"
              min="0.1"
              max="0.9"
              step="0.05"
              value={settings.threshold}
              onChange={(e) =>
                updateSetting("threshold", Number(e.target.value))
              }
              className="w-full accent-[#38d6a5]"
            />

            <div className="mt-2 flex justify-between text-xs text-slate-500">
              <span>10% — More sensitive</span>
              <span>90% — More restrictive</span>
            </div>

            <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-slate-400">
              <Info size={15} className="mt-0.5 shrink-0 text-blue-400" />
              This is a saved default preference. It does not automatically
              change the threshold used by the Transactions page yet.
            </p>
          </div>

          {/* Default model */}
          <div>
            <label className="mb-3 block text-sm font-medium text-slate-200">
              Default Machine Learning Model
            </label>

            <select
              value={settings.defaultModel}
              onChange={(e) =>
                updateSetting("defaultModel", e.target.value)
              }
              className={inputClass}
            >
              <option value="HistGradientBoosting">
                HistGradientBoosting
              </option>
              <option value="Random Forest">
                Random Forest
              </option>
              <option value="Logistic Regression">
                Logistic Regression
              </option>
              <option value="Dummy">
                Dummy Baseline
              </option>
            </select>

            <p className="mt-2 text-xs text-slate-500">
              Preferred model for future transaction analysis.
            </p>
          </div>

          {/* Page size */}
          <div>
            <label className="mb-3 block text-sm font-medium text-slate-200">
              History Records Per Page
            </label>

            <select
              value={settings.pageSize}
              onChange={(e) =>
                updateSetting("pageSize", Number(e.target.value))
              }
              className={inputClass}
            >
              <option value={10}>10 records</option>
              <option value={20}>20 records</option>
              <option value={50}>50 records</option>
            </select>
          </div>
        </div>
      </section>

      {/* Security information */}
      <section className="rounded-2xl border border-[#243248] bg-[#101b2b] p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-xl bg-purple-500/10 p-3 text-purple-400">
            <ShieldCheck size={21} />
          </div>

          <div>
            <h2 className="font-semibold">Security & Information</h2>
            <p className="text-xs text-slate-400">
              Application information
            </p>
          </div>
        </div>

        <div className="divide-y divide-[#243248]">
          <div className="flex items-center justify-between py-4">
            <span className="text-sm text-slate-400">
              Application
            </span>
            <span className="text-sm font-medium">
              BlockGuard
            </span>
          </div>

          <div className="flex items-center justify-between py-4">
            <span className="text-sm text-slate-400">
              Detection System
            </span>
            <span className="text-sm font-medium">
              Machine Learning
            </span>
          </div>

          <div className="flex items-center justify-between py-4">
            <span className="text-sm text-slate-400">
              Database
            </span>
            <span className="text-sm font-medium">
              SQLite
            </span>
          </div>

          <div className="flex items-center justify-between py-4">
            <span className="text-sm text-slate-400">
              API Framework
            </span>
            <span className="text-sm font-medium">
              FastAPI
            </span>
          </div>

          <div className="flex items-center justify-between py-4">
            <span className="text-sm text-slate-400">
              Frontend
            </span>
            <span className="text-sm font-medium">
              React + Vite
            </span>
          </div>
        </div>
      </section>

      {/* Reset */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[#243248] bg-[#101b2b] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-semibold">
            Reset Preferences
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            Restore the default application preferences.
          </p>
        </div>

        <button
          onClick={resetSettings}
          className="rounded-xl border border-red-500/30 px-4 py-2.5 text-sm font-semibold text-red-400 transition hover:bg-red-500/10"
        >
          Reset to Defaults
        </button>
      </div>
    </div>
  );
}
