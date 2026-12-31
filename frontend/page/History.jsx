
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Activity,
  Search,
  RefreshCw,
  ShieldCheck,
  ShieldAlert,
  Database,
  Clock,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Filter,
  TrendingUp,
} from "lucide-react";

import api from "../services/api";

// --------------------------------------------------
// CONSTANTS
// --------------------------------------------------

const PAGE_SIZES = [10, 20, 50];

const DEFAULT_PAGE_SIZE = 10;

const cardStyle =
  "rounded-2xl border border-[#243248] bg-[#101b2b] p-5";

// --------------------------------------------------
// SETTINGS
// --------------------------------------------------

function getSavedPageSize() {
  try {
    const saved = localStorage.getItem("blockguard_settings");

    if (!saved) return DEFAULT_PAGE_SIZE;

    const settings = JSON.parse(saved);
    const pageSize = Number(settings.pageSize);

    return PAGE_SIZES.includes(pageSize)
      ? pageSize
      : DEFAULT_PAGE_SIZE;
  } catch (error) {
    console.error("Unable to load saved page size:", error);
    return DEFAULT_PAGE_SIZE;
  }
}

function savePageSize(pageSize) {
  try {
    const saved = localStorage.getItem("blockguard_settings");

    const settings = saved ? JSON.parse(saved) : {};

    localStorage.setItem(
      "blockguard_settings",
      JSON.stringify({
        ...settings,
        pageSize,
      })
    );
  } catch (error) {
    console.error("Unable to save page size:", error);
  }
}

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const formatDate = (date) => {
  if (!date) return "—";

  const normalizedDate =
    typeof date === "string" && !date.endsWith("Z")
      ? date.replace(" ", "T") + "Z"
      : date;

  const parsedDate = new Date(normalizedDate);

  if (Number.isNaN(parsedDate.getTime())) {
    return date;
  }

  return parsedDate.toLocaleString();
};

const formatPercentage = (value) => {
  const number = Number(value);

  if (!Number.isFinite(number)) return "—";

  return `${(number * 100).toFixed(2)}%`;
};

// --------------------------------------------------
// STAT CARD
// --------------------------------------------------

function StatCard({ title, value, icon: Icon, color, subtitle }) {
  return (
    <div className={cardStyle}>
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{title}</p>

        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={21} />
        </div>
      </div>

      <p className="mt-4 text-3xl font-bold text-white">
        {Number(value || 0).toLocaleString()}
      </p>

      {subtitle && (
        <p className="mt-2 text-xs text-slate-500">
          {subtitle}
        </p>
      )}
    </div>
  );
}

// --------------------------------------------------
// CLASSIFICATION BADGE
// --------------------------------------------------

function ClassificationBadge({ classification }) {
  const isIllicit =
    String(classification).toLowerCase() === "illicit";

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${
        isIllicit
          ? "bg-red-500/10 text-red-400"
          : "bg-emerald-500/10 text-emerald-400"
      }`}
    >
      {isIllicit ? (
        <ShieldAlert size={14} />
      ) : (
        <ShieldCheck size={14} />
      )}

      {classification || "Unknown"}
    </span>
  );
}

// --------------------------------------------------
// PROBABILITY BAR
// --------------------------------------------------

function ProbabilityBar({ value }) {
  const probability = Number(value);

  if (!Number.isFinite(probability)) {
    return <span className="text-slate-500">—</span>;
  }

  const percentage = Math.min(
    100,
    Math.max(0, probability * 100)
  );

  const color =
    percentage >= 70
      ? "#fb7185"
      : percentage >= 40
        ? "#f5b942"
        : "#38d6a5";

  return (
    <div className="min-w-[130px]">
      <div className="mb-2 flex items-center justify-between">
        <span
          className="text-sm font-semibold"
          style={{ color }}
        >
          {percentage.toFixed(2)}%
        </span>
      </div>

      <div className="h-1.5 overflow-hidden rounded-full bg-[#243248]">
        <div
          className="h-full rounded-full transition-all"
          style={{
            width: `${percentage}%`,
            backgroundColor: color,
          }}
        />
      </div>
    </div>
  );
}

// --------------------------------------------------
// PAGINATION
// --------------------------------------------------

function Pagination({
  currentPage,
  totalPages,
  pageSize,
  setPageSize,
  onPageChange,
  totalRecords,
}) {
  if (totalRecords === 0) return null;

  const start = (currentPage - 1) * pageSize + 1;

  const end = Math.min(
    currentPage * pageSize,
    totalRecords
  );

  return (
    <div className="flex flex-col gap-4 border-t border-[#243248] p-5 sm:flex-row sm:items-center sm:justify-between">

      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
        <span>
          Showing{" "}
          <strong className="text-white">{start}</strong>
          {" - "}
          <strong className="text-white">{end}</strong>
          {" of "}
          <strong className="text-white">
            {totalRecords}
          </strong>
        </span>

        <select
          value={pageSize}
          onChange={(e) => {
            const newSize = Number(e.target.value);

            setPageSize(newSize);
            savePageSize(newSize);
            onPageChange(1);
          }}
          className="rounded-lg border border-[#243248] bg-[#080f1c] px-3 py-2 text-xs text-white outline-none focus:border-emerald-400"
        >
          {PAGE_SIZES.map((size) => (
            <option key={size} value={size}>
              {size} per page
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className="rounded-lg border border-[#243248] p-2 text-slate-300 transition hover:bg-[#243248] disabled:cursor-not-allowed disabled:opacity-30"
          aria-label="Previous page"
        >
          <ChevronLeft size={18} />
        </button>

        <span className="min-w-[90px] text-center text-sm text-slate-300">
          Page {currentPage} of {totalPages}
        </span>

        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          className="rounded-lg border border-[#243248] p-2 text-slate-300 transition hover:bg-[#243248] disabled:cursor-not-allowed disabled:opacity-30"
          aria-label="Next page"
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
}

// --------------------------------------------------
// MAIN PAGE
// --------------------------------------------------

export default function History() {
  const [history, setHistory] = useState([]);

  const [stats, setStats] = useState({
    total: 0,
    licit: 0,
    illicit: 0,
  });

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const [currentPage, setCurrentPage] = useState(1);

  // Initialize from Settings
  const [pageSize, setPageSize] = useState(
    getSavedPageSize
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ----------------------------------------------
  // LOAD HISTORY
  // ----------------------------------------------

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [historyResponse, statsResponse] =
        await Promise.all([
          api.get("/history", {
            params: { limit: 500 },
          }),

          api.get("/history/stats"),
        ]);

      setHistory(
        historyResponse.data.history || []
      );

      setStats({
        total: Number(statsResponse.data.total || 0),
        licit: Number(statsResponse.data.licit || 0),
        illicit: Number(statsResponse.data.illicit || 0),
      });
    } catch (err) {
      console.error(err);

      setError(
        err.response?.data?.detail ||
          "Unable to load transaction history."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  // ----------------------------------------------
  // FILTER HISTORY
  // ----------------------------------------------

  const filteredHistory = useMemo(() => {
    const normalizedSearch = search
      .trim()
      .toLowerCase();

    return history.filter((item) => {
      const txId = String(item.tx_id || "").toLowerCase();

      const matchesSearch =
        txId.includes(normalizedSearch);

      const classification = String(
        item.classification || ""
      ).toLowerCase();

      const matchesFilter =
        filter === "all" ||
        classification === filter;

      return matchesSearch && matchesFilter;
    });
  }, [history, search, filter]);

  // ----------------------------------------------
  // PAGINATION CALCULATIONS
  // ----------------------------------------------

  const totalPages = Math.max(
    1,
    Math.ceil(filteredHistory.length / pageSize)
  );

  const paginatedHistory = useMemo(() => {
    const start = (currentPage - 1) * pageSize;

    return filteredHistory.slice(
      start,
      start + pageSize
    );
  }, [filteredHistory, currentPage, pageSize]);

  // ----------------------------------------------
  // RESET PAGE WHEN FILTER CHANGES
  // ----------------------------------------------

  useEffect(() => {
    setCurrentPage(1);
  }, [search, filter]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  // ----------------------------------------------
  // STATISTICS
  // ----------------------------------------------

  const licitPercentage =
    stats.total > 0
      ? (stats.licit / stats.total) * 100
      : 0;

  const illicitPercentage =
    stats.total > 0
      ? (stats.illicit / stats.total) * 100
      : 0;

  // ----------------------------------------------
  // RENDER
  // ----------------------------------------------

  return (
    <div className="space-y-8 text-slate-100">

      {/* HEADER */}

      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-emerald-400">
            <Activity size={16} />
            BLOCKCHAIN SECURITY
          </div>

          <h1 className="text-3xl font-bold">
            Analysis History
          </h1>

          <p className="mt-2 text-slate-400">
            Review previously analyzed blockchain transactions.
          </p>
        </div>

        <button
          onClick={loadHistory}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-xl border border-[#243248] bg-[#101b2b] px-4 py-3 transition hover:border-emerald-400 disabled:opacity-50"
        >
          <RefreshCw
            size={17}
            className={loading ? "animate-spin" : ""}
          />

          Refresh
        </button>
      </div>

      {/* ERROR */}

      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-red-400">
          <AlertCircle size={20} />
          <p className="text-sm">{String(error)}</p>
        </div>
      )}

      {/* STATISTICS */}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Total Analyses"
          value={stats.total}
          icon={Database}
          color="bg-blue-500/10 text-blue-400"
          subtitle="Recorded transaction analyses"
        />

        <StatCard
          title="Licit Transactions"
          value={stats.licit}
          icon={ShieldCheck}
          color="bg-emerald-500/10 text-emerald-400"
          subtitle={`${licitPercentage.toFixed(2)}% of recorded analyses`}
        />

        <StatCard
          title="Illicit Transactions"
          value={stats.illicit}
          icon={ShieldAlert}
          color="bg-red-500/10 text-red-400"
          subtitle={`${illicitPercentage.toFixed(2)}% of recorded analyses`}
        />
      </div>

      {/* DISTRIBUTION */}

      <div className={cardStyle}>
        <div className="mb-4 flex items-center gap-2">
          <TrendingUp
            size={19}
            className="text-emerald-400"
          />

          <h2 className="font-semibold text-white">
            Classification Distribution
          </h2>
        </div>

        <div className="mb-3 flex justify-between text-xs text-slate-400">
          <span>Licit</span>
          <span>Illicit</span>
        </div>

        <div className="flex h-3 overflow-hidden rounded-full bg-[#243248]">
          <div
            className="h-full bg-emerald-400 transition-all"
            style={{ width: `${licitPercentage}%` }}
          />

          <div
            className="h-full bg-red-400 transition-all"
            style={{ width: `${illicitPercentage}%` }}
          />
        </div>

        <div className="mt-4 flex flex-wrap gap-6 text-xs">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            <span className="text-slate-300">
              Licit: {licitPercentage.toFixed(2)}%
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
            <span className="text-slate-300">
              Illicit: {illicitPercentage.toFixed(2)}%
            </span>
          </div>
        </div>
      </div>

      {/* HISTORY TABLE */}

      <div className="overflow-hidden rounded-2xl border border-[#243248] bg-[#101b2b]">

        {/* TABLE HEADER */}

        <div className="border-b border-[#243248] p-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">

            <div>
              <h2 className="text-lg font-semibold">
                Transaction Records
              </h2>

              <p className="mt-1 text-sm text-slate-400">
                {filteredHistory.length.toLocaleString()} records displayed
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Default page size: {pageSize} records
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">

              {/* SEARCH */}

              <div className="relative">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                />

                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search transaction ID"
                  className="w-full rounded-xl border border-[#243248] bg-[#080f1c] py-3 pl-10 pr-4 text-sm outline-none transition focus:border-emerald-400 sm:w-64"
                />
              </div>

              {/* FILTER */}

              <div className="relative">
                <Filter
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                />

                <select
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  className="w-full appearance-none rounded-xl border border-[#243248] bg-[#080f1c] py-3 pl-10 pr-8 text-sm outline-none focus:border-emerald-400 sm:w-48"
                >
                  <option value="all">
                    All classifications
                  </option>

                  <option value="licit">
                    Licit
                  </option>

                  <option value="illicit">
                    Illicit
                  </option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* LOADING */}

        {loading ? (
          <div className="p-16 text-center text-slate-400">
            <RefreshCw
              size={28}
              className="mx-auto mb-4 animate-spin text-emerald-400"
            />

            Loading transaction history...
          </div>
        ) : filteredHistory.length === 0 ? (
          /* EMPTY STATE */

          <div className="p-16 text-center">
            <Database
              size={35}
              className="mx-auto mb-4 text-slate-600"
            />

            <p className="font-medium text-slate-300">
              No transactions found
            </p>

            <p className="mt-2 text-sm text-slate-500">
              Perform an analysis or change your filters.
            </p>

            {(search || filter !== "all") && (
              <button
                onClick={() => {
                  setSearch("");
                  setFilter("all");
                }}
                className="mt-4 text-sm font-medium text-emerald-400 hover:text-emerald-300"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          /* TABLE */

          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">

              <thead className="bg-[#080f1c] text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-5 py-4">
                    Transaction ID
                  </th>

                  <th className="px-5 py-4">
                    Classification
                  </th>

                  <th className="px-5 py-4">
                    Illicit Probability
                  </th>

                  <th className="px-5 py-4">
                    Model
                  </th>

                  <th className="px-5 py-4">
                    Timestep
                  </th>

                  <th className="px-5 py-4">
                    Date
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#243248]">
                {paginatedHistory.map((item, index) => (
                  <tr
                    key={item.id ?? item.tx_id ?? index}
                    className="transition hover:bg-[#162438]"
                  >
                    <td className="px-5 py-4 font-mono text-sm text-slate-300">
                      {item.tx_id}
                    </td>

                    <td className="px-5 py-4">
                      <ClassificationBadge
                        classification={item.classification}
                      />
                    </td>

                    <td className="px-5 py-4">
                      <ProbabilityBar
                        value={item.probability_illicit}
                      />
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-300">
                      {item.model || "—"}
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-400">
                      {item.timestep ?? "—"}
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-400">
                      <div className="flex items-center gap-2">
                        <Clock size={14} />
                        {formatDate(item.created_at)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* PAGINATION */}

        {!loading && filteredHistory.length > 0 && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            pageSize={pageSize}
            setPageSize={setPageSize}
            onPageChange={setCurrentPage}
            totalRecords={filteredHistory.length}
          />
        )}
      </div>

      {/* FOOTER */}

      <div className="border-t border-[#243248] pt-4">
        <p className="text-xs leading-relaxed text-slate-500">
          Historical predictions represent machine learning
          estimates and should not be interpreted as confirmed
          illicit activity. Classification results depend on
          the selected model and its decision threshold.
        </p>
      </div>
    </div>
  );
}
