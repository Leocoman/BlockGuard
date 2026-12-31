
import { useCallback, useEffect, useState } from "react";
import {
  Coins,
  RefreshCw,
  ExternalLink,
  Wallet,
  Layers3,
  Users,
  Building2,
  Handshake,
  Globe,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

const API_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8004";

const CONTRACT_ADDRESS =
  "0x4118FDd80D98Fa0C0675B1FAEA817A07Db8C859F";

const EXPLORER_URL =
  `https://sepolia.etherscan.io/address/${CONTRACT_ADDRESS}`;

const ALLOCATIONS = [
  {
    name: "Development and ecosystem",
    amount: 30000000,
    percentage: 30,
    wallet: "0xe070CD9dD0e8495306cD60352d5692428b6F86b7",
    color: "#10b981",
    icon: Layers3,
  },
  {
    name: "Treasury",
    amount: 20000000,
    percentage: 20,
    wallet: "0xf0302a428936979b975f3f591e769C742FCc4552",
    color: "#3b82f6",
    icon: Building2,
  },
  {
    name: "Team and collaborators",
    amount: 15000000,
    percentage: 15,
    wallet: "0xc75Fc228114Dc718feA626E8637364cDebfa46f0",
    color: "#8b5cf6",
    icon: Users,
  },
  {
    name: "Partnerships and research",
    amount: 15000000,
    percentage: 15,
    wallet: "0xAb1d271C514CF6bfcbee5ABf7779020A1C6D0655",
    color: "#f59e0b",
    icon: Handshake,
  },
  {
    name: "Community and adoption",
    amount: 10000000,
    percentage: 10,
    wallet: "0x4bF636D9bEAF97E1a945f6184a4Dfed07019C499",
    color: "#ec4899",
    icon: Globe,
  },
  {
    name: "Strategic reserve",
    amount: 10000000,
    percentage: 10,
    wallet: "0x3124c35E7368390f0F846Fc01aC826eE05CdaA84",
    color: "#06b6d4",
    icon: ShieldCheck,
  },
];

function formatNumber(value, maximumFractionDigits = 2) {
  const number = Number(value);

  if (!Number.isFinite(number)) return "—";

  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits,
  }).format(number);
}

function shortenAddress(address) {
  if (!address) return "Address unavailable";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

function StatCard({ title, value, subtitle, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{title}</p>
        <div className="rounded-xl bg-emerald-500/10 p-2.5">
          <Icon size={20} className="text-emerald-400" />
        </div>
      </div>

      <h3 className="mt-4 text-2xl font-bold text-white">
        {value}
      </h3>

      <p className="mt-1 text-xs text-slate-500">
        {subtitle}
      </p>
    </div>
  );
}

function Tokenomics() {
  const [tokenInfo, setTokenInfo] = useState(null);
  const [balances, setBalances] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadTokenData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const infoResponse = await fetch(`${API_URL}/bgu/info`);

      if (!infoResponse.ok) {
        throw new Error(
          `Could not retrieve token information (${infoResponse.status}).`
        );
      }

      const info = await infoResponse.json();
      setTokenInfo(info);

      const balanceResults = await Promise.all(
        ALLOCATIONS.map(async (allocation) => {
          try {
            const response = await fetch(
              `${API_URL}/bgu/balance/${allocation.wallet}`
            );

            if (!response.ok) {
              throw new Error(`HTTP ${response.status}`);
            }

            const data = await response.json();

            return {
              wallet: allocation.wallet,
              balance: Number(data.balance),
              error: null,
            };
          } catch (balanceError) {
            return {
              wallet: allocation.wallet,
              balance: null,
              error: balanceError.message,
            };
          }
        })
      );

      const nextBalances = {};

      balanceResults.forEach((result) => {
        nextBalances[result.wallet] = result;
      });

      setBalances(nextBalances);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.message || "Unable to load BGU token information.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTokenData();
  }, [loadTokenData]);

  const totalAllocated = ALLOCATIONS.reduce(
    (sum, item) => sum + item.amount,
    0
  );

  const totalOnWallets = ALLOCATIONS.reduce((sum, item) => {
    const balance = balances[item.wallet]?.balance;

    return sum + (Number.isFinite(balance) ? balance : 0);
  }, 0);

  const chartData = ALLOCATIONS.map((item) => ({
    name: item.name,
    value: item.amount,
    percentage: item.percentage,
    color: item.color,
  }));

  const supply = tokenInfo?.raw_total_supply
    ? Number(tokenInfo.raw_total_supply) / 1e18
    : tokenInfo?.total_supply != null
      ? Number(tokenInfo.total_supply)
      : 100000000;

  return (
    <div className="min-h-screen space-y-7 bg-slate-950 p-4 text-white md:p-7">

      {/* HEADER */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-bold tracking-[0.25em] text-emerald-400">
            <Coins size={16} />
            BLOCKGUARD
          </div>

          <h1 className="text-3xl font-bold tracking-tight">
            Tokenomics
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            BGU token supply, allocation and wallet distribution.
          </p>
        </div>

        <button
          onClick={loadTokenData}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm font-medium text-slate-200 transition hover:border-emerald-500 hover:text-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          {loading ? "Updating..." : "Refresh balances"}
        </button>
      </div>

      {/* NETWORK STATUS */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-3">
        <span className="flex items-center gap-2 text-sm font-medium text-emerald-400">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          Sepolia Test Network
        </span>

        <span className="text-xs text-slate-500">
          Chain ID: 11155111
        </span>

        <span className="text-xs text-slate-500">
          Symbol: BGU
        </span>
      </div>

      {/* ERROR */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">Backend connection error</p>
            <p className="mt-1">{error}</p>
            <p className="mt-2 text-xs text-red-300/70">
              Check that the FastAPI backend is running on port 8004.
            </p>
          </div>
        </div>
      )}

      {/* STATS */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total supply"
          value={`${formatNumber(supply, 0)} BGU`}
          subtitle="Fixed token supply"
          icon={Coins}
        />

        <StatCard
          title="Allocated"
          value={`${formatNumber(totalAllocated, 0)} BGU`}
          subtitle="Six distribution categories"
          icon={Layers3}
        />

        <StatCard
          title="Destination wallets"
          value="6"
          subtitle="Distribution accounts"
          icon={Wallet}
        />

        <StatCard
          title="Wallet balances"
          value={`${formatNumber(totalOnWallets, 2)} BGU`}
          subtitle="Sum of balances retrieved from API"
          icon={ShieldCheck}
        />
      </div>

      {/* CHART AND CONTRACT */}
      <div className="grid gap-6 xl:grid-cols-2">

        {/* ALLOCATION CHART */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="mb-5">
            <h2 className="text-lg font-semibold">
              Token allocation
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Distribution of the 100 million BGU tokens.
            </p>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={75}
                  outerRadius={112}
                  paddingAngle={3}
                  stroke="none"
                >
                  {chartData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={entry.color}
                    />
                  ))}
                </Pie>

                <Tooltip
                  formatter={(value) => [
                    `${formatNumber(value, 0)} BGU`,
                    "Allocation",
                  ]}
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    border: "1px solid #334155",
                    borderRadius: "12px",
                    color: "#fff",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {ALLOCATIONS.map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between gap-3"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="truncate text-xs text-slate-300">
                    {item.name}
                  </span>
                </div>

                <span className="shrink-0 text-xs font-semibold text-white">
                  {item.percentage}%
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* CONTRACT INFORMATION */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <h2 className="text-lg font-semibold">
            Smart contract
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            BGU ERC-20 token deployed on Ethereum Sepolia.
          </p>

          <div className="mt-6 space-y-5">

            <div>
              <p className="text-xs text-slate-500">
                Token name
              </p>
              <p className="mt-1 font-semibold text-white">
                {tokenInfo?.name || "BlockGuard Utility Token"}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">
                Token symbol
              </p>
              <p className="mt-1 font-semibold text-emerald-400">
                {tokenInfo?.symbol || "BGU"}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">
                Contract address
              </p>

              <div className="mt-2 flex flex-wrap items-center gap-3">
                <code className="break-all rounded-lg bg-slate-950 px-3 py-2 text-xs text-emerald-300">
                  {CONTRACT_ADDRESS}
                </code>

                <a
                  href={EXPLORER_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300"
                >
                  Etherscan
                  <ExternalLink size={13} />
                </a>
              </div>
            </div>

            <div>
              <p className="text-xs text-slate-500">
                Network
              </p>
              <p className="mt-1 text-sm text-white">
                {tokenInfo?.network || "Sepolia"}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">
                Last updated
              </p>
              <p className="mt-1 text-sm text-white">
                {lastUpdated
                  ? lastUpdated.toLocaleString()
                  : "Not updated yet"}
              </p>
            </div>

            <a
              href={EXPLORER_URL}
              target="_blank"
              rel="noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-400"
            >
              View contract on Etherscan
              <ExternalLink size={16} />
            </a>
          </div>
        </section>
      </div>

      {/* WALLET DISTRIBUTION */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
        <div className="mb-6">
          <h2 className="text-lg font-semibold">
            Distribution wallets
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Six destination wallets and their live BGU balances.
          </p>
        </div>

        <div className="space-y-4">
          {ALLOCATIONS.map((item) => {
            const Icon = item.icon;
            const walletData = balances[item.wallet];
            const balance = walletData?.balance;
            const balanceLoaded = Number.isFinite(balance);
            const balancePercentage = balanceLoaded
              ? Math.min((balance / item.amount) * 100, 100)
              : 0;

            return (
              <div
                key={item.wallet}
                className="rounded-xl border border-slate-800 bg-slate-950/60 p-4"
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">

                  <div className="flex min-w-0 items-center gap-3">
                    <div className="rounded-xl bg-slate-800 p-3">
                      <Icon
                        size={20}
                        style={{ color: item.color }}
                      />
                    </div>

                    <div className="min-w-0">
                      <h3 className="font-semibold text-white">
                        {item.name}
                      </h3>

                      <a
                        href={`https://sepolia.etherscan.io/address/${item.wallet}`}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-xs text-slate-400 hover:text-emerald-400"
                      >
                        {shortenAddress(item.wallet)}
                        <ExternalLink size={12} />
                      </a>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-6 lg:min-w-64">
                    <div>
                      <p className="text-xs text-slate-500">
                        Allocation
                      </p>
                      <p className="mt-1 font-semibold text-white">
                        {formatNumber(item.amount, 0)} BGU
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        Current balance
                      </p>
                      <p className="mt-1 font-semibold text-emerald-400">
                        {loading && !walletData
                          ? "Loading..."
                          : balanceLoaded
                            ? `${formatNumber(balance)} BGU`
                            : "Unavailable"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="mb-2 flex justify-between text-xs">
                    <span className="text-slate-500">
                      Balance relative to allocation
                    </span>
                    <span className="text-slate-300">
                      {balanceLoaded
                        ? `${balancePercentage.toFixed(2)}%`
                        : "—"}
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${balancePercentage}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>

                {walletData?.error && (
                  <p className="mt-2 flex items-center gap-2 text-xs text-amber-400">
                    <AlertCircle size={13} />
                    Could not retrieve this wallet balance.
                  </p>
                )}

                {balanceLoaded &&
                  balance >= item.amount && (
                    <p className="mt-3 flex items-center gap-2 text-xs text-emerald-400">
                      <CheckCircle2 size={14} />
                      Allocation target reached.
                    </p>
                  )}
              </div>
            );
          })}
        </div>
      </section>

      {/* TOKEN UTILITY */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
        <h2 className="text-lg font-semibold">
          BGU utility
        </h2>

        <p className="mt-1 text-sm text-slate-400">
          Intended functions of the BlockGuard utility token.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              title: "Advanced analysis",
              description: "Access to advanced blockchain fraud analysis.",
            },
            {
              title: "Premium API",
              description: "Higher API usage limits and premium services.",
            },
            {
              title: "Detailed reports",
              description: "Access to extended transaction analysis reports.",
            },
            {
              title: "Enterprise services",
              description: "Additional features for institutional users.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-xl border border-slate-800 bg-slate-950/60 p-4"
            >
              <h3 className="font-semibold text-white">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      <p className="pb-3 text-center text-xs text-slate-600">
        BlockGuard BGU Tokenomics · Ethereum Sepolia · Academic test deployment
      </p>
    </div>
  );
}

export default Tokenomics;
