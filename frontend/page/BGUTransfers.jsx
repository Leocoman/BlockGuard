
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  ArrowDownLeft,
  ArrowUpRight,
  Blocks,
  CheckCircle2,
  Coins,
  ExternalLink,
  RefreshCw,
  Search,
  Wallet,
  AlertCircle,
} from "lucide-react";

const API_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8004";

const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";

function shortAddress(address) {
  if (!address) return "—";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

function formatNumber(value) {
  return new Intl.NumberFormat("en-US").format(Number(value || 0));
}

function formatDate(datetime, timestamp) {
  const date = datetime
    ? new Date(datetime)
    : new Date(Number(timestamp) * 1000);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString();
}

function StatCard({ title, value, subtitle, icon: Icon }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-[#101b2d] p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{title}</p>
        <div className="rounded-lg bg-blue-500/10 p-2">
          <Icon size={20} className="text-blue-400" />
        </div>
      </div>

      <p className="mt-4 text-2xl font-bold text-white">
        {value}
      </p>

      <p className="mt-1 text-xs text-slate-500">
        {subtitle}
      </p>
    </div>
  );
}

export default function BGUTransfers() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [limit, setLimit] = useState(100);
  const [search, setSearch] = useState("");

  const loadTransfers = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await fetch(
        `${API_URL}/bgu/transfers?limit=${limit}&scan_blocks=1000`
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.detail || "Unable to load BGU transfer history."
        );
      }

      setData(result);
    } catch (err) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [limit]);

  useEffect(() => {
    loadTransfers();
  }, [loadTransfers]);

  const transactions = data?.transactions || [];

  const filteredTransactions = transactions.filter((tx) => {
    const query = search.toLowerCase().trim();

    if (!query) return true;

    return (
      tx.tx_hash?.toLowerCase().includes(query) ||
      tx.from_address?.toLowerCase().includes(query) ||
      tx.to_address?.toLowerCase().includes(query) ||
      String(tx.block_number).includes(query)
    );
  });

  const mintCount = transactions.filter(
    (tx) => tx.from_address?.toLowerCase() === ZERO_ADDRESS
  ).length;

  const transferCount = transactions.length - mintCount;

  return (
    <div className="space-y-8 text-white">

      {/* HEADER */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <Activity className="text-blue-400" size={22} />
            <span className="text-sm font-medium text-blue-400">
              BLOCKCHAIN / BGU TOKEN
            </span>
          </div>

          <h1 className="text-3xl font-bold">
            BGU Transfer History
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Real ERC-20 token transfers recorded on Ethereum Sepolia.
          </p>
        </div>

        <button
          onClick={() => loadTransfers(true)}
          disabled={loading || refreshing}
          className="flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#142238] px-4 py-3 text-sm font-medium transition hover:bg-[#1c304c] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            size={17}
            className={refreshing ? "animate-spin" : ""}
          />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* NETWORK INFORMATION */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
        <CheckCircle2 size={20} className="text-emerald-400" />

        <span className="text-sm font-medium text-emerald-400">
          {data?.network || "Ethereum Sepolia"}
        </span>

        <span className="rounded-md bg-emerald-500/10 px-2 py-1 text-xs text-emerald-400">
          Chain ID: {data?.chain_id || 11155111}
        </span>

        <span className="text-xs text-slate-400">
          Contract: {shortAddress(data?.contract_address)}
        </span>

        <span className="ml-auto text-xs text-slate-500">
          {data?.success ? "Connected" : "Loading blockchain data"}
        </span>
      </div>

      {/* ERROR */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4">
          <AlertCircle className="mt-0.5 text-red-400" size={20} />

          <div>
            <p className="font-semibold text-red-400">
              Failed to load transactions
            </p>
            <p className="mt-1 text-sm text-red-300">
              {error}
            </p>
            <button
              onClick={() => loadTransfers()}
              className="mt-3 text-sm font-semibold text-red-300 underline"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {/* STATISTICS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Events Found"
          value={loading ? "..." : formatNumber(data?.total_found)}
          subtitle="Events returned by the API"
          icon={Activity}
        />

        <StatCard
          title="Returned Transactions"
          value={loading ? "..." : formatNumber(data?.returned)}
          subtitle="Records in the current response"
          icon={Blocks}
        />

        <StatCard
          title="Token Transfers"
          value={loading ? "..." : formatNumber(transferCount)}
          subtitle="BGU distribution transfers"
          icon={ArrowUpRight}
        />

        <StatCard
          title="Mint Events"
          value={loading ? "..." : formatNumber(mintCount)}
          subtitle="Initial token creation"
          icon={Coins}
        />
      </div>

      {/* SCAN INFORMATION */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-[#101b2d] p-4">
          <p className="text-xs text-slate-500">Latest Block</p>
          <p className="mt-2 font-semibold text-white">
            {data ? formatNumber(data.latest_block) : "—"}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#101b2d] p-4">
          <p className="text-xs text-slate-500">Scanned Range</p>
          <p className="mt-2 font-semibold text-white">
            {data
              ? `${formatNumber(data.from_block)} – ${formatNumber(data.to_block)}`
              : "—"}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#101b2d] p-4">
          <p className="text-xs text-slate-500">Blocks Scanned</p>
          <p className="mt-2 font-semibold text-white">
            {data ? formatNumber(data.scanned_blocks) : "—"}
          </p>
        </div>
      </div>

      {/* TRANSACTIONS TABLE */}
      <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#101b2d]">

        <div className="flex flex-col justify-between gap-4 border-b border-slate-800 p-5 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-lg font-bold">
              Token Transactions
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              On-chain ERC-20 Transfer events
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search address, hash or block..."
                className="w-full rounded-lg border border-slate-700 bg-[#080f1c] py-2.5 pl-10 pr-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-500 sm:w-72"
              />
            </div>

            <select
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
              className="rounded-lg border border-slate-700 bg-[#080f1c] px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500"
            >
              <option value={25}>25 records</option>
              <option value={50}>50 records</option>
              <option value={100}>100 records</option>
              <option value={250}>250 records</option>
              <option value={500}>500 records</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <RefreshCw
              size={28}
              className="animate-spin text-blue-400"
            />
            <p className="mt-4 text-sm text-slate-400">
              Loading blockchain transactions...
            </p>
          </div>
        ) : filteredTransactions.length === 0 ? (
          <div className="py-20 text-center">
            <Wallet
              size={36}
              className="mx-auto text-slate-600"
            />
            <p className="mt-4 font-medium text-slate-300">
              No transactions found
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Try changing your search.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-left">
                <thead className="border-b border-slate-800 bg-[#0c1728]">
                  <tr className="text-xs uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-4">Transaction</th>
                    <th className="px-5 py-4">From</th>
                    <th className="px-5 py-4">To</th>
                    <th className="px-5 py-4">Amount</th>
                    <th className="px-5 py-4">Block</th>
                    <th className="px-5 py-4">Date</th>
                    <th className="px-5 py-4">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-800/80">
                  {filteredTransactions.map((tx) => {
                    const isMint =
                      tx.from_address?.toLowerCase() === ZERO_ADDRESS;

                    return (
                      <tr
                        key={`${tx.tx_hash}-${tx.log_index}`}
                        className="transition hover:bg-[#17263b]"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <div className="rounded-lg bg-blue-500/10 p-2">
                              {isMint ? (
                                <Coins
                                  size={16}
                                  className="text-blue-400"
                                />
                              ) : (
                                <Activity
                                  size={16}
                                  className="text-blue-400"
                                />
                              )}
                            </div>

                            <div>
                              <a
                                href={tx.explorer_url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-sm font-medium text-blue-400 hover:text-blue-300"
                              >
                                {shortAddress(tx.tx_hash)}
                                <ExternalLink
                                  size={12}
                                  className="ml-1 inline"
                                />
                              </a>

                              <p className="mt-1 text-xs text-slate-500">
                                {isMint ? "Token Mint" : "BGU Transfer"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2 text-sm text-slate-300">
                            <ArrowUpRight
                              size={15}
                              className="text-orange-400"
                            />
                            {isMint
                              ? "Token Contract"
                              : shortAddress(tx.from_address)}
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2 text-sm text-slate-300">
                            <ArrowDownLeft
                              size={15}
                              className="text-emerald-400"
                            />
                            {shortAddress(tx.to_address)}
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <p className="font-semibold text-white">
                            {formatNumber(tx.amount_formatted)}{" "}
                            <span className="text-xs text-blue-400">
                              {tx.symbol}
                            </span>
                          </p>
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-300">
                          {formatNumber(tx.block_number)}
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-400">
                          {formatDate(tx.datetime, tx.timestamp)}
                        </td>

                        <td className="px-5 py-4">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-400">
                            <CheckCircle2 size={13} />
                            {tx.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col justify-between gap-2 border-t border-slate-800 px-5 py-4 text-xs text-slate-500 sm:flex-row">
              <span>
                Showing {filteredTransactions.length} of{" "}
                {transactions.length} returned records
              </span>

              <span>
                Network: Ethereum Sepolia · Token: BGU
              </span>
            </div>
          </>
        )}
      </div>

      {/* CONTRACT FOOTER */}
      <div className="rounded-xl border border-slate-800 bg-[#101b2d] p-5">
        <p className="text-sm font-semibold text-slate-300">
          BGU Smart Contract
        </p>

        <div className="mt-3 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <code className="break-all text-xs text-blue-400">
            {data?.contract_address ||
              "0x4118FDd80D98Fa0C0675B1FAEA817A07Db8C859F"}
          </code>

          <a
            href={`https://sepolia.etherscan.io/address/${
              data?.contract_address ||
              "0x4118FDd80D98Fa0C0675B1FAEA817A07Db8C859F"
            }`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300"
          >
            View Contract
            <ExternalLink size={15} />
          </a>
        </div>
      </div>

    </div>
  );
}
