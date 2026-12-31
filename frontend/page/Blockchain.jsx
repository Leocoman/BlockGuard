
import { useEffect, useMemo, useState } from "react";
import axios from "axios";

import {
  Blocks,
  ShieldCheck,
  Wallet,
  Activity,
  RefreshCw,
  Search,
  Send,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Clock,
  Database,
  Link2,
  Loader2,
  History,
  SearchCheck,
  FileSearch,
  Hash,
  Box
} from "lucide-react";

const API_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8004";

const api = axios.create({
  baseURL: API_URL,
  timeout: 60000
});

const EXPLORER_URL = "https://sepolia.etherscan.io";


function formatDate(timestamp) {
  if (!timestamp) return "Not available";

  const date = new Date(Number(timestamp) * 1000);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleString();
}


function shortenAddress(address) {
  if (!address) return "Not available";

  if (address.length < 18) return address;

  return `${address.slice(0, 8)}...${address.slice(-6)}`;
}


function StatusCard({
  title,
  value,
  description,
  icon: Icon,
  status
}) {
  return (
    <div className="rounded-2xl border border-[#243248] bg-[#101b2b] p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{title}</p>

        <div className="rounded-xl bg-slate-800 p-2">
          <Icon size={20} className="text-emerald-400" />
        </div>
      </div>

      <h3 className="mt-4 break-all text-xl font-bold text-white">
        {value}
      </h3>

      <p className="mt-2 text-xs text-slate-500">
        {description}
      </p>

      {status && (
        <div className="mt-3 flex items-center gap-2 text-xs">
          <span
            className={`h-2 w-2 rounded-full ${
              status === "success"
                ? "bg-emerald-400"
                : "bg-red-400"
            }`}
          />

          <span
            className={
              status === "success"
                ? "text-emerald-400"
                : "text-red-400"
            }
          >
            {status === "success"
              ? "Operational"
              : "Unavailable"}
          </span>
        </div>
      )}
    </div>
  );
}


function InfoItem({ label, value, mono = false }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-slate-500">{label}</p>

      <p
        className={`mt-2 break-all text-sm text-slate-300 ${
          mono ? "font-mono" : ""
        }`}
      >
        {value ?? "--"}
      </p>
    </div>
  );
}


function RiskBadge({ illicit }) {
  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${
        illicit
          ? "border-red-800 bg-red-950/40 text-red-400"
          : "border-emerald-800 bg-emerald-950/40 text-emerald-400"
      }`}
    >
      {illicit ? "Illicit" : "Licit"}
    </span>
  );
}


export default function Blockchain() {
  // =====================================================
  // BLOCKCHAIN STATUS
  // =====================================================

  const [blockchainStatus, setBlockchainStatus] = useState(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [statusError, setStatusError] = useState("");

  // =====================================================
  // RECORD ANALYSIS
  // =====================================================

  const [txId, setTxId] = useState("230425980");
  const [modelName, setModelName] = useState("random_forest");

  const [recording, setRecording] = useState(false);
  const [recordResult, setRecordResult] = useState(null);
  const [recordError, setRecordError] = useState("");

  // =====================================================
  // SEARCH ANALYSIS
  // =====================================================

  const [searching, setSearching] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [searchError, setSearchError] = useState("");

  // =====================================================
  // ON-CHAIN HISTORY
  // =====================================================

  const [blockchainHistory, setBlockchainHistory] = useState([]);
  const [historySearch, setHistorySearch] = useState("");
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [historyError, setHistoryError] = useState("");
  const [historyInfo, setHistoryInfo] = useState(null);

  // =====================================================
  // FETCH BLOCKCHAIN STATUS
  // =====================================================

  async function fetchBlockchainStatus() {
    setLoadingStatus(true);
    setStatusError("");

    try {
      const response = await api.get("/blockchain/status");

      setBlockchainStatus(response.data);
    } catch (error) {
      setBlockchainStatus(null);

      setStatusError(
        error.response?.data?.detail ||
        error.message ||
        "Could not connect to blockchain."
      );
    } finally {
      setLoadingStatus(false);
    }
  }

  // =====================================================
  // FETCH REAL SMART CONTRACT EVENTS
  // =====================================================

  async function fetchBlockchainHistory() {
    setLoadingHistory(true);
    setHistoryError("");

    try {
      const response = await api.get("/blockchain/history", {
        params: {
          limit: 100
        }
      });

      const data = response.data;

      setBlockchainHistory(data.history || []);

      setHistoryInfo({
        network: data.network,
        latestBlock: data.latest_block,
        scannedFromBlock: data.scanned_from_block,
        scannedToBlock: data.scanned_to_block,
        totalFound: data.total_found ?? data.count ?? 0
      });
    } catch (error) {
      setBlockchainHistory([]);
      setHistoryInfo(null);

      setHistoryError(
        error.response?.data?.detail ||
        error.message ||
        "Could not retrieve blockchain event history."
      );
    } finally {
      setLoadingHistory(false);
    }
  }

  // =====================================================
  // REFRESH ALL
  // =====================================================

  async function refreshAll() {
    await Promise.all([
      fetchBlockchainStatus(),
      fetchBlockchainHistory()
    ]);
  }

  // =====================================================
  // RECORD ANALYSIS
  // =====================================================

  async function recordAnalysis(event) {
    event.preventDefault();

    const cleanTxId = txId.trim();

    if (!cleanTxId || !/^\d+$/.test(cleanTxId)) {
      setRecordError("Enter a valid numeric transaction ID.");
      return;
    }

    setRecording(true);
    setRecordError("");
    setRecordResult(null);
    setAnalysis(null);
    setSearchError("");

    try {
      const response = await api.post(
        `/blockchain/record/${encodeURIComponent(cleanTxId)}`,
        null,
        {
          params: {
            model_name: modelName
          }
        }
      );

      setRecordResult(response.data);

      // Retrieve the analysis after registration.
      await searchAnalysis(cleanTxId);

      // Refresh actual contract events.
      await fetchBlockchainHistory();
    } catch (error) {
      setRecordError(
        error.response?.data?.detail ||
        error.message ||
        "Failed to record analysis."
      );
    } finally {
      setRecording(false);
    }
  }

  // =====================================================
  // SEARCH ANALYSIS BY DATASET ID
  // =====================================================

  async function searchAnalysis(id = txId) {
    const cleanId = String(id).trim();

    if (!cleanId || !/^\d+$/.test(cleanId)) {
      setSearchError("Enter a valid numeric transaction ID.");
      return;
    }

    setSearching(true);
    setSearchError("");
    setAnalysis(null);

    try {
      const response = await api.get(
        `/blockchain/analysis/${encodeURIComponent(cleanId)}`
      );

      setAnalysis(
        response.data.blockchain_analysis || response.data
      );
    } catch (error) {
      setSearchError(
        error.response?.data?.detail ||
        error.message ||
        "Analysis not found."
      );
    } finally {
      setSearching(false);
    }
  }

  // =====================================================
  // INITIAL LOAD
  // =====================================================

  useEffect(() => {
    refreshAll();
  }, []);

  // =====================================================
  // NORMALIZED STATUS VALUES
  // =====================================================

  const status = blockchainStatus || {};

  const connected =
    status.connected === true ||
    status.is_connected === true;

  const authorized =
    status.wallet_authorized === true ||
    status.authorized === true;

  const chainId = status.chain_id ?? "Unknown";

  const contractAddress =
    status.contract_address ||
    status.contractAddress ||
    status.address ||
    "Not configured";

  const walletAddress =
    status.wallet_address ||
    status.account ||
    status.wallet ||
    "Not available";

  // =====================================================
  // TRANSACTION HASH
  // =====================================================

  const transactionHash =
    recordResult?.blockchain?.blockchain_tx_hash ||
    recordResult?.blockchain?.transaction_hash ||
    recordResult?.blockchain?.tx_hash ||
    recordResult?.transaction_hash ||
    recordResult?.tx_hash ||
    "";

  const transactionKey =
    recordResult?.blockchain?.transaction_key ||
    recordResult?.transaction_key ||
    "";

  // =====================================================
  // FILTER HISTORY
  // =====================================================

  const filteredHistory = useMemo(() => {
    const query = historySearch.trim().toLowerCase();

    if (!query) return blockchainHistory;

    return blockchainHistory.filter((item) => {
      return [
        item.transaction_key,
        item.blockchain_tx_hash,
        item.model_version,
        item.analyzer,
        String(item.block_number),
        String(item.risk_score)
      ]
        .filter(Boolean)
        .some((value) =>
          String(value).toLowerCase().includes(query)
        );
    });
  }, [blockchainHistory, historySearch]);

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <div className="min-h-screen space-y-8 text-white">

      {/* =================================================
          HEADER
      ================================================= */}

      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="flex items-center gap-2 text-emerald-400">
            <Blocks size={20} />

            <span className="text-xs font-bold tracking-[2px]">
              BLOCKGUARD / WEB3
            </span>
          </div>

          <h1 className="mt-3 text-3xl font-bold">
            Blockchain Explorer
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Ethereum smart contract monitoring and fraud analysis verification.
          </p>
        </div>

        <button
          onClick={refreshAll}
          disabled={loadingStatus || loadingHistory}
          className="flex items-center justify-center gap-2 rounded-xl border border-[#2b3b52] bg-[#101b2b] px-4 py-3 text-sm text-slate-300 transition hover:border-emerald-500 hover:text-emerald-400 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={
              loadingStatus || loadingHistory
                ? "animate-spin"
                : ""
            }
          />

          Refresh Explorer
        </button>
      </div>

      {/* =================================================
          NETWORK ERROR
      ================================================= */}

      {statusError && (
        <div className="flex items-start gap-3 rounded-xl border border-red-900/60 bg-red-950/30 p-4 text-sm text-red-300">
          <AlertCircle size={20} />

          <div>
            <p className="font-semibold">
              Blockchain connection error
            </p>

            <p className="mt-1 break-words">
              {statusError}
            </p>
          </div>
        </div>
      )}

      {/* =================================================
          STATUS CARDS
      ================================================= */}

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">

        <StatusCard
          title="Network"
          value={
            loadingStatus
              ? "Checking..."
              : connected
                ? "Sepolia"
                : "Offline"
          }
          description={`Chain ID: ${chainId}`}
          icon={Activity}
          status={connected ? "success" : "error"}
        />

        <StatusCard
          title="Wallet Authorization"
          value={
            loadingStatus
              ? "Checking..."
              : authorized
                ? "Authorized"
                : "Not authorized"
          }
          description="Smart contract analyzer permission"
          icon={Wallet}
          status={authorized ? "success" : "error"}
        />

        <StatusCard
          title="Smart Contract"
          value={
            contractAddress === "Not configured"
              ? contractAddress
              : shortenAddress(contractAddress)
          }
          description="FraudRegistry deployed contract"
          icon={ShieldCheck}
        />

        <StatusCard
          title="On-chain Events"
          value={
            loadingHistory
              ? "Loading..."
              : blockchainHistory.length
          }
          description="Registrations found in scanned blocks"
          icon={History}
          status={historyError ? "error" : "success"}
        />

      </div>

      {/* =================================================
          CONTRACT INFORMATION
      ================================================= */}

      <section className="rounded-2xl border border-[#243248] bg-[#101b2b] p-6">

        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-xl bg-emerald-950 p-3">
            <Database
              className="text-emerald-400"
              size={22}
            />
          </div>

          <div>
            <h2 className="font-bold text-white">
              Smart Contract Information
            </h2>

            <p className="text-xs text-slate-500">
              FraudRegistry deployed on Ethereum Sepolia
            </p>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2">

          <InfoItem
            label="Contract Address"
            value={contractAddress}
            mono
          />

          <InfoItem
            label="Connected Wallet"
            value={walletAddress}
            mono
          />

          <InfoItem
            label="Network"
            value={status.network || "Sepolia"}
          />

          <InfoItem
            label="Chain ID"
            value={chainId}
          />

          <InfoItem
            label="Wallet Authorization"
            value={
              authorized
                ? "Authorized analyzer"
                : "Not authorized"
            }
          />

          <InfoItem
            label="Latest Block"
            value={
              historyInfo?.latestBlock ?? "Not available"
            }
          />

        </div>

        {contractAddress.startsWith("0x") && (
          <a
            href={`${EXPLORER_URL}/address/${contractAddress}`}
            target="_blank"
            rel="noreferrer"
            className="mt-5 inline-flex items-center gap-2 text-sm text-emerald-400 hover:text-emerald-300"
          >
            View contract on Etherscan
            <ExternalLink size={15} />
          </a>
        )}

      </section>

      {/* =================================================
          RECORD ANALYSIS
      ================================================= */}

      <section className="rounded-2xl border border-[#243248] bg-[#101b2b] p-6">

        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-blue-950/60 p-3">
            <Send className="text-blue-400" size={22} />
          </div>

          <div>
            <h2 className="font-bold">
              Record ML Analysis
            </h2>

            <p className="text-xs text-slate-500">
              Store a machine learning fraud analysis on the blockchain.
            </p>
          </div>
        </div>

        <form
          onSubmit={recordAnalysis}
          className="space-y-5"
        >

          <div className="grid gap-5 md:grid-cols-2">

            <div>
              <label className="mb-2 block text-sm text-slate-400">
                Transaction ID
              </label>

              <input
                type="text"
                value={txId}
                onChange={(event) =>
                  setTxId(event.target.value)
                }
                placeholder="Example: 230425980"
                className="w-full rounded-xl border border-[#2b3b52] bg-[#080f1c] px-4 py-3 text-sm text-white outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-400">
                Machine Learning Model
              </label>

              <select
                value={modelName}
                onChange={(event) =>
                  setModelName(event.target.value)
                }
                className="w-full rounded-xl border border-[#2b3b52] bg-[#080f1c] px-4 py-3 text-sm text-white outline-none focus:border-emerald-500"
              >
                <option value="random_forest">
                  Random Forest
                </option>

                <option value="histgradientboosting">
                  HistGradientBoosting
                </option>

                <option value="logistic_regression">
                  Logistic Regression
                </option>

                <option value="dummy">
                  Dummy
                </option>
              </select>
            </div>

          </div>

          <button
            type="submit"
            disabled={
              recording ||
              !connected ||
              !authorized ||
              loadingStatus
            }
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 font-semibold text-[#07131a] transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40 md:w-auto"
          >
            {recording ? (
              <>
                <Loader2
                  size={18}
                  className="animate-spin"
                />

                Recording on blockchain...
              </>
            ) : (
              <>
                <Send size={17} />
                Record Analysis
              </>
            )}
          </button>

          {(!connected || !authorized) && !loadingStatus && (
            <p className="text-xs text-amber-400">
              Recording is disabled until the network and analyzer authorization are confirmed.
            </p>
          )}

        </form>

        {recordError && (
          <div className="mt-5 flex gap-2 rounded-xl border border-red-900/60 bg-red-950/30 p-4 text-sm text-red-300">
            <AlertCircle size={18} />
            <span>{recordError}</span>
          </div>
        )}

        {recordResult && (
          <div className="mt-6 rounded-xl border border-emerald-800/60 bg-emerald-950/20 p-5">

            <div className="flex items-center gap-2 text-emerald-400">
              <CheckCircle2 size={20} />

              <span className="font-semibold">
                Analysis confirmed on blockchain
              </span>
            </div>

            <p className="mt-3 text-sm text-slate-300">
              {recordResult.message ||
                "The analysis was successfully recorded."}
            </p>

            <div className="mt-5 grid gap-5 md:grid-cols-2">

              <InfoItem
                label="Transaction ID"
                value={recordResult.analysis?.tx_id ?? txId}
              />

              <InfoItem
                label="Risk Score"
                value={
                  recordResult.analysis?.risk_score != null
                    ? `${recordResult.analysis.risk_score} / 100`
                    : "--"
                }
              />

              <InfoItem
                label="Classification"
                value={
                  recordResult.analysis?.classification ?? "--"
                }
              />

              <InfoItem
                label="Model"
                value={
                  recordResult.analysis?.model ?? modelName
                }
              />

              <InfoItem
                label="Block Number"
                value={
                  recordResult.blockchain?.block_number ?? "--"
                }
              />

              <InfoItem
                label="Network"
                value={
                  recordResult.blockchain?.network ?? "Sepolia"
                }
              />

            </div>

            {transactionHash && (
              <div className="mt-5 border-t border-emerald-900/50 pt-5">

                <p className="text-xs text-slate-500">
                  Ethereum Transaction Hash
                </p>

                <p className="mt-2 break-all font-mono text-xs text-emerald-400">
                  {transactionHash}
                </p>

                <a
                  href={`${EXPLORER_URL}/tx/${transactionHash}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-2 text-sm text-emerald-400 hover:text-emerald-300"
                >
                  View transaction on Etherscan
                  <ExternalLink size={15} />
                </a>

              </div>
            )}

            {transactionKey && (
              <div className="mt-4">
                <p className="text-xs text-slate-500">
                  Dataset Transaction Fingerprint
                </p>

                <p className="mt-2 break-all font-mono text-xs text-slate-400">
                  {transactionKey}
                </p>
              </div>
            )}

          </div>
        )}

      </section>

      {/* =================================================
          SEARCH ANALYSIS BY DATASET ID
      ================================================= */}

      <section className="rounded-2xl border border-[#243248] bg-[#101b2b] p-6">

        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-purple-950/50 p-3">
            <Search className="text-purple-400" size={22} />
          </div>

          <div>
            <h2 className="font-bold">
              Blockchain Analysis Lookup
            </h2>

            <p className="text-xs text-slate-500">
              Retrieve a previously stored analysis using its dataset Transaction ID.
            </p>
          </div>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            searchAnalysis();
          }}
          className="flex flex-col gap-3 sm:flex-row"
        >

          <input
            type="text"
            value={txId}
            onChange={(event) =>
              setTxId(event.target.value)
            }
            placeholder="Transaction ID"
            className="min-w-0 flex-1 rounded-xl border border-[#2b3b52] bg-[#080f1c] px-4 py-3 text-sm text-white outline-none focus:border-emerald-500"
          />

          <button
            type="submit"
            disabled={searching}
            className="flex items-center justify-center gap-2 rounded-xl border border-[#2b3b52] bg-[#1a2940] px-5 py-3 text-sm text-white transition hover:border-emerald-500 disabled:opacity-50"
          >
            {searching ? (
              <Loader2
                size={17}
                className="animate-spin"
              />
            ) : (
              <Search size={17} />
            )}

            Search
          </button>

        </form>

        {searchError && (
          <div className="mt-5 flex gap-2 rounded-xl border border-amber-900/60 bg-amber-950/20 p-4 text-sm text-amber-300">
            <AlertCircle size={18} />
            <span>{searchError}</span>
          </div>
        )}

        {analysis && (
          <div className="mt-6 rounded-xl border border-[#2b3b52] bg-[#080f1c] p-5">

            <div className="mb-5 flex items-center justify-between gap-3">

              <h3 className="font-semibold text-white">
                Stored Blockchain Analysis
              </h3>

              <span
                className={`rounded-full border px-3 py-1 text-xs ${
                  analysis.exists
                    ? "border-emerald-800 bg-emerald-950/50 text-emerald-400"
                    : "border-red-800 bg-red-950/50 text-red-400"
                }`}
              >
                {analysis.exists
                  ? "Verified on-chain"
                  : "Not verified"}
              </span>

            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

              <div>
                <p className="text-xs text-slate-500">
                  Risk Score
                </p>

                <p className="mt-2 text-2xl font-bold text-white">
                  {analysis.risk_score ?? "--"}

                  <span className="text-sm text-slate-500">
                    {" "} / 100
                  </span>
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">
                  Classification
                </p>

                <p
                  className={`mt-2 text-lg font-bold ${
                    analysis.is_illicit
                      ? "text-red-400"
                      : "text-emerald-400"
                  }`}
                >
                  {analysis.is_illicit === true
                    ? "Illicit"
                    : analysis.is_illicit === false
                      ? "Licit"
                      : "Unknown"}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">
                  Model Version
                </p>

                <p className="mt-2 break-all text-sm font-semibold text-white">
                  {analysis.model_version || "--"}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">
                  Timestamp
                </p>

                <p className="mt-2 flex items-center gap-2 text-sm text-slate-300">
                  <Clock size={15} />

                  {formatDate(analysis.timestamp)}
                </p>
              </div>

              <div className="sm:col-span-2">
                <p className="text-xs text-slate-500">
                  Transaction Fingerprint
                </p>

                <p className="mt-2 break-all font-mono text-xs text-slate-300">
                  {analysis.transaction_key || "--"}
                </p>
              </div>

            </div>

            <p className="mt-5 text-xs leading-5 text-slate-500">
              The contract lookup returns the stored analysis data.
              Its original Ethereum transaction hash is available in
              the on-chain event history below.
            </p>

          </div>
        )}

      </section>

      {/* =================================================
          ON-CHAIN REGISTRATION HISTORY
      ================================================= */}

      <section className="rounded-2xl border border-[#243248] bg-[#101b2b] p-6">

        <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">

          <div className="flex items-center gap-3">

            <div className="rounded-xl bg-emerald-950/60 p-3">
              <History
                className="text-emerald-400"
                size={22}
              />
            </div>

            <div>
              <h2 className="font-bold">
                On-chain Registration History
              </h2>

              <p className="text-xs text-slate-500">
                Real AnalysisRecorded events retrieved from FraudRegistry.
              </p>
            </div>

          </div>

          <button
            onClick={fetchBlockchainHistory}
            disabled={loadingHistory}
            className="flex items-center justify-center gap-2 rounded-xl border border-[#2b3b52] bg-[#17243a] px-4 py-2.5 text-sm text-slate-300 transition hover:border-emerald-500 hover:text-emerald-400 disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              className={
                loadingHistory ? "animate-spin" : ""
              }
            />

            Refresh History
          </button>

        </div>

        {/* HISTORY SUMMARY */}

        <div className="mb-5 grid gap-4 sm:grid-cols-3">

          <div className="rounded-xl border border-[#243248] bg-[#080f1c] p-4">
            <p className="text-xs text-slate-500">
              Events Retrieved
            </p>

            <p className="mt-2 text-2xl font-bold text-white">
              {loadingHistory
                ? "..."
                : blockchainHistory.length}
            </p>
          </div>

          <div className="rounded-xl border border-[#243248] bg-[#080f1c] p-4">
            <p className="text-xs text-slate-500">
              Latest Scanned Block
            </p>

            <p className="mt-2 text-2xl font-bold text-white">
              {historyInfo?.latestBlock ?? "--"}
            </p>
          </div>

          <div className="rounded-xl border border-[#243248] bg-[#080f1c] p-4">
            <p className="text-xs text-slate-500">
              Events Found in Scan
            </p>

            <p className="mt-2 text-2xl font-bold text-white">
              {historyInfo?.totalFound ?? "--"}
            </p>
          </div>

        </div>

        {/* SCAN RANGE */}

        {historyInfo && (
          <div className="mb-5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <Database size={14} />

            <span>
              Network: {historyInfo.network}
            </span>

            <span>•</span>

            <span>
              Scanned blocks:{" "}
              {historyInfo.scannedFromBlock} –{" "}
              {historyInfo.scannedToBlock}
            </span>
          </div>
        )}

        {/* HISTORY SEARCH */}

        <div className="mb-5">

          <label className="mb-2 block text-sm text-slate-400">
            Search blockchain registrations
          </label>

          <div className="relative">

            <Search
              size={17}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
            />

            <input
              type="text"
              value={historySearch}
              onChange={(event) =>
                setHistorySearch(event.target.value)
              }
              placeholder="Search fingerprint, transaction hash, model, wallet or block..."
              className="w-full rounded-xl border border-[#2b3b52] bg-[#080f1c] py-3 pl-11 pr-4 text-sm text-white outline-none focus:border-emerald-500"
            />

          </div>

        </div>

        {/* HISTORY ERROR */}

        {historyError && (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-900/60 bg-red-950/30 p-4 text-sm text-red-300">

            <AlertCircle size={18} />

            <div>
              <p className="font-semibold">
                Could not load on-chain history
              </p>

              <p className="mt-1 break-words">
                {historyError}
              </p>
            </div>

          </div>
        )}

        {/* LOADING */}

        {loadingHistory && (
          <div className="flex items-center justify-center gap-3 py-12 text-sm text-slate-400">
            <Loader2
              size={20}
              className="animate-spin text-emerald-400"
            />

            Reading smart contract events...
          </div>
        )}

        {/* EMPTY STATE */}

        {!loadingHistory &&
          !historyError &&
          filteredHistory.length === 0 && (
            <div className="rounded-xl border border-dashed border-[#2b3b52] bg-[#080f1c] px-5 py-12 text-center">

              <SearchCheck
                size={32}
                className="mx-auto text-slate-500"
              />

              <h3 className="mt-4 font-semibold text-white">
                No registrations found
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                {blockchainHistory.length === 0
                  ? "No AnalysisRecorded events were found in the scanned block range."
                  : "Try another search term."}
              </p>

            </div>
          )}

        {/* EVENT LIST */}

        {!loadingHistory && filteredHistory.length > 0 && (
          <div className="space-y-4">

            {filteredHistory.map((item, index) => (
              <div
                key={`${item.blockchain_tx_hash}-${index}`}
                className="rounded-xl border border-[#2b3b52] bg-[#080f1c] p-5 transition hover:border-emerald-800/70"
              >

                {/* EVENT HEADER */}

                <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">

                  <div className="flex items-center gap-3">

                    <div className="rounded-lg bg-emerald-950/50 p-2">
                      <CheckCircle2
                        size={19}
                        className="text-emerald-400"
                      />
                    </div>

                    <div>
                      <p className="font-semibold text-white">
                        Analysis Recorded
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        Block #{item.block_number}
                      </p>
                    </div>

                  </div>

                  <RiskBadge illicit={item.is_illicit} />

                </div>

                {/* EVENT DETAILS */}

                <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

                  <div>
                    <p className="text-xs text-slate-500">
                      Risk Score
                    </p>

                    <p className="mt-2 text-xl font-bold text-white">
                      {item.risk_score}

                      <span className="text-sm text-slate-500">
                        {" "} / 100
                      </span>
                    </p>
                  </div>

                  <InfoItem
                    label="Model Version"
                    value={item.model_version}
                  />

                  <InfoItem
                    label="Registration Timestamp"
                    value={formatDate(item.timestamp)}
                  />

                  <InfoItem
                    label="Analyzer Wallet"
                    value={shortenAddress(item.analyzer)}
                    mono
                  />

                  <InfoItem
                    label="Block Number"
                    value={item.block_number}
                  />

                  <InfoItem
                    label="Network"
                    value="Ethereum Sepolia"
                  />

                </div>

                {/* FINGERPRINT */}

                <div className="mt-5 border-t border-[#243248] pt-4">

                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Hash size={14} />
                    Dataset Transaction Fingerprint
                  </div>

                  <p className="mt-2 break-all font-mono text-xs text-slate-400">
                    {item.transaction_key}
                  </p>

                </div>

                {/* ETHEREUM TRANSACTION */}

                <div className="mt-4">

                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Link2 size={14} />
                    Ethereum Transaction Hash
                  </div>

                  <p className="mt-2 break-all font-mono text-xs text-emerald-400">
                    {item.blockchain_tx_hash}
                  </p>

                </div>

                {/* EXPLORER LINKS */}

                <div className="mt-5 flex flex-wrap gap-4 border-t border-[#243248] pt-4">

                  <a
                    href={
                      item.etherscan_url ||
                      `${EXPLORER_URL}/tx/${item.blockchain_tx_hash}`
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 text-sm text-emerald-400 hover:text-emerald-300"
                  >
                    View transaction
                    <ExternalLink size={14} />
                  </a>

                  <a
                    href={
                      item.block_url ||
                      `${EXPLORER_URL}/block/${item.block_number}`
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"
                  >
                    <Box size={14} />
                    View block
                    <ExternalLink size={14} />
                  </a>

                </div>

              </div>
            ))}

          </div>
        )}

        {/* HISTORY FOOTER */}

        {!loadingHistory && blockchainHistory.length > 0 && (
          <p className="mt-5 text-xs text-slate-500">
            Showing {filteredHistory.length} of{" "}
            {blockchainHistory.length} retrieved events.
            Event data is read from the Ethereum Sepolia smart contract.
          </p>
        )}

      </section>

      {/* =================================================
          BLOCKCHAIN DATA INTEGRITY
      ================================================= */}

      <section className="rounded-2xl border border-blue-900/40 bg-blue-950/20 p-5">

        <div className="flex items-start gap-3">

          <ShieldCheck
            className="mt-1 text-blue-400"
            size={22}
          />

          <div>

            <h3 className="font-semibold text-blue-300">
              Blockchain Data Integrity
            </h3>

            <p className="mt-2 text-sm leading-6 text-slate-400">
              BlockGuard stores a transaction fingerprint, fraud risk
              score, classification, model version and timestamp on
              Ethereum Sepolia. The AnalysisRecorded event provides
              a verifiable audit trail for each registration.
            </p>

            <p className="mt-2 text-xs leading-5 text-slate-500">
              Note: The Elliptic dataset transaction ID is converted
              into a deterministic fingerprint. It is not the original
              Bitcoin transaction hash. The Ethereum transaction hash
              identifies the actual blockchain registration. Sepolia
              is a test network, not Ethereum mainnet.
            </p>

          </div>

        </div>

      </section>

    </div>
  );
}
