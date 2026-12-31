
import { useEffect, useMemo, useState } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LineChart,
  Line,
} from "recharts";

import api from "../services/api";

const COLORS = {
  licit: "#38d6a5",
  illicit: "#f05265",
  accent: "#638cff",
};

const cardStyle =
  "min-w-0 rounded-xl border border-[#243248] bg-[#101b2b] p-4 sm:p-5";

function StatCard({ title, value, subtitle, color }) {
  return (
    <div className={cardStyle}>
      <p className="text-sm text-slate-400">{title}</p>

      <h2
        className="mt-3 break-words text-2xl font-bold sm:text-3xl"
        style={{ color }}
      >
        {value}
      </h2>

      <p className="mt-2 text-xs leading-relaxed text-slate-500">
        {subtitle}
      </p>
    </div>
  );
}

function ChartCard({ title, children }) {
  return (
    <div className={cardStyle}>
      <h3 className="mb-5 text-base font-semibold text-white sm:text-lg">
        {title}
      </h3>

      {children}
    </div>
  );
}

function FeatureRankingCard({ title, features, color }) {
  const topFeatures = [...features]
    .filter((item) => Number.isFinite(Number(item.importance)))
    .sort((a, b) => Number(b.importance) - Number(a.importance))
    .slice(0, 5);

  return (
    <div className={cardStyle}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-white sm:text-base">
          {title}
        </h3>

        <span
          className="rounded-md px-2 py-1 text-xs"
          style={{
            color,
            backgroundColor: `${color}15`,
          }}
        >
          Top 5
        </span>
      </div>

      {topFeatures.length === 0 ? (
        <p className="text-sm text-slate-500">
          No ranking data available.
        </p>
      ) : (
        <div className="space-y-4">
          {topFeatures.map((item, index) => {
            const maxImportance = Number(topFeatures[0]?.importance) || 1;
            const percentage =
              (Number(item.importance) / maxImportance) * 100;

            return (
              <div key={item.feature}>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#080f1c] text-xs font-bold text-slate-400">
                      {index + 1}
                    </span>

                    <span className="break-all font-mono text-xs text-slate-200 sm:text-sm">
                      {item.feature}
                    </span>
                  </div>

                  <span className="font-mono text-[10px] text-slate-400 sm:text-xs">
                    {Number(item.importance).toExponential(3)}
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-[#080f1c]">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${percentage}%`,
                      backgroundColor: color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <p className="mt-5 border-t border-[#243248] pt-3 text-xs leading-relaxed text-slate-500">
        Ranked by permutation importance using average precision.
      </p>
    </div>
  );
}

function InsightCard({ number, title, description, color }) {
  return (
    <div className="min-w-0 rounded-xl border border-[#243248] bg-[#080f1c] p-4 sm:p-5">
      <div className="mb-3 flex items-center gap-3">
        <span
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold"
          style={{
            backgroundColor: `${color}18`,
            color,
          }}
        >
          {number}
        </span>

        <h4 className="font-semibold text-white">{title}</h4>
      </div>

      <p className="break-words text-sm leading-relaxed text-slate-400">
        {description}
      </p>
    </div>
  );
}

function LoadingCard({ message }) {
  return (
    <div className={cardStyle}>
      <p className="text-sm text-slate-400">{message}</p>
    </div>
  );
}

function ErrorCard({ message }) {
  return (
    <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400 sm:p-5">
      {message}
    </div>
  );
}

export default function Analytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [featureData, setFeatureData] = useState({
    histgradientboosting: [],
    random_forest: [],
  });

  const [featureLoading, setFeatureLoading] = useState(true);
  const [featureError, setFeatureError] = useState("");

  // Fetch transaction analytics
  useEffect(() => {
    let active = true;

    const fetchAnalytics = async () => {
      try {
        const response = await api.get("/analytics");

        if (active) {
          setData(response.data);
        }
      } catch (err) {
        console.error("Analytics error:", err);

        if (active) {
          setError("Failed to load analytics data.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchAnalytics();

    return () => {
      active = false;
    };
  }, []);

  // Fetch global feature importance
  useEffect(() => {
    let active = true;

    const fetchFeatureImportance = async () => {
      try {
        const [histResponse, rfResponse] = await Promise.all([
          api.get("/feature-importance/histgradientboosting"),
          api.get("/feature-importance/random_forest"),
        ]);

        if (active) {
          setFeatureData({
            histgradientboosting:
              histResponse.data.features || [],
            random_forest:
              rfResponse.data.features || [],
          });
        }
      } catch (err) {
        console.error("Feature importance error:", err);

        if (active) {
          setFeatureError(
            "Failed to load global feature importance."
          );
        }
      } finally {
        if (active) {
          setFeatureLoading(false);
        }
      }
    };

    fetchFeatureImportance();

    return () => {
      active = false;
    };
  }, []);

  // Merge feature importance from both models
  const comparisonData = useMemo(() => {
    const featureMap = new Map();

    featureData.histgradientboosting.forEach((item) => {
      featureMap.set(item.feature, {
        feature: item.feature,
        histgradientboosting: Number(item.importance) || 0,
        random_forest: 0,
      });
    });

    featureData.random_forest.forEach((item) => {
      const existing = featureMap.get(item.feature) || {
        feature: item.feature,
        histgradientboosting: 0,
        random_forest: 0,
      };

      existing.random_forest = Number(item.importance) || 0;
      featureMap.set(item.feature, existing);
    });

    return Array.from(featureMap.values()).sort(
      (a, b) =>
        Math.max(b.histgradientboosting, b.random_forest) -
        Math.max(a.histgradientboosting, a.random_forest)
    );
  }, [featureData]);

  // Features present in both Top 15 lists
  const commonFeatures = useMemo(() => {
    return featureData.histgradientboosting
      .filter((histItem) =>
        featureData.random_forest.some(
          (rfItem) => rfItem.feature === histItem.feature
        )
      )
      .map((item) => item.feature);
  }, [featureData]);

  if (loading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        <LoadingCard message="Loading analytics..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        <ErrorCard message={error} />
      </div>
    );
  }

  const summary = data?.summary || {
    total: 0,
    licit: 0,
    illicit: 0,
    avg_illicit_probability: 0,
  };

  const classificationData = [
    { name: "Licit", value: summary.licit },
    { name: "Illicit", value: summary.illicit },
  ];

  const hasAnalyses = summary.total > 0;

  const agreementPercentage =
    Math.min((commonFeatures.length / 15) * 100, 100);

  return (
    <div className="w-full min-w-0 space-y-6 overflow-hidden p-4 sm:p-6">
      {/* Header */}
      <div className="min-w-0">
        <h1 className="text-2xl font-bold text-white">
          Analytics
        </h1>

        <p className="mt-1 text-sm text-slate-400">
          Blockchain transaction analysis and ML insights
        </p>
      </div>

      {/* Transaction Analytics */}
      {!hasAnalyses ? (
        <div className={cardStyle}>
          <h3 className="text-lg font-semibold text-white">
            No analytics available
          </h3>

          <p className="mt-2 text-sm text-slate-400">
            Analyze some transactions to populate your dashboard.
          </p>
        </div>
      ) : (
        <>
          {/* Statistics */}
          <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total Analyses"
              value={summary.total}
              subtitle="Transactions analyzed"
              color="#ffffff"
            />

            <StatCard
              title="Licit Transactions"
              value={summary.licit}
              subtitle="Classified as licit"
              color={COLORS.licit}
            />

            <StatCard
              title="Illicit Transactions"
              value={summary.illicit}
              subtitle="Classified as illicit"
              color={COLORS.illicit}
            />

            <StatCard
              title="Average Illicit Probability"
              value={`${(
                Number(summary.avg_illicit_probability || 0) * 100
              ).toFixed(2)}%`}
              subtitle="Average model score"
              color={COLORS.accent}
            />
          </div>

          {/* Classification and Timeline */}
          <div className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-2">
            {/* Classification Distribution */}
            <ChartCard title="Classification Distribution">
              <div className="h-[260px] min-w-0 sm:h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={classificationData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius="72%"
                      innerRadius="48%"
                      paddingAngle={4}
                    >
                      <Cell fill={COLORS.licit} />
                      <Cell fill={COLORS.illicit} />
                    </Pie>

                    <Tooltip
                      contentStyle={{
                        background: "#101b2b",
                        border: "1px solid #243248",
                        borderRadius: "8px",
                        color: "#fff",
                      }}
                    />

                    <Legend
                      wrapperStyle={{
                        fontSize: "12px",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            {/* Analysis Timeline */}
            <ChartCard title="Analysis Timeline">
              {data?.timeline?.length > 0 ? (
                <div className="h-[260px] min-w-0 sm:h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={data.timeline}
                      margin={{
                        top: 10,
                        right: 10,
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
                        minTickGap={20}
                      />

                      <YAxis
                        stroke="#94a3b8"
                        allowDecimals={false}
                        tick={{ fontSize: 10 }}
                        width={40}
                      />

                      <Tooltip
                        contentStyle={{
                          background: "#101b2b",
                          border: "1px solid #243248",
                          borderRadius: "8px",
                        }}
                      />

                      <Legend
                        wrapperStyle={{
                          fontSize: "12px",
                        }}
                      />

                      <Line
                        type="monotone"
                        dataKey="licit"
                        name="Licit"
                        stroke={COLORS.licit}
                        strokeWidth={2}
                        dot={false}
                        activeDot={{ r: 5 }}
                      />

                      <Line
                        type="monotone"
                        dataKey="illicit"
                        name="Illicit"
                        stroke={COLORS.illicit}
                        strokeWidth={2}
                        dot={false}
                        activeDot={{ r: 5 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="flex h-[260px] items-center justify-center text-sm text-slate-500">
                  No timeline data available.
                </div>
              )}
            </ChartCard>
          </div>

          {/* Model Analysis Comparison */}
          <ChartCard title="Model Analysis Comparison">
            {data?.by_model?.length > 0 ? (
              <div className="h-[280px] min-w-0 sm:h-[320px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.by_model}
                    margin={{
                      top: 10,
                      right: 10,
                      left: -15,
                      bottom: 5,
                    }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#243248"
                    />

                    <XAxis
                      dataKey="model"
                      stroke="#94a3b8"
                      tick={{ fontSize: 10 }}
                      interval={0}
                    />

                    <YAxis
                      stroke="#94a3b8"
                      allowDecimals={false}
                      tick={{ fontSize: 10 }}
                      width={40}
                    />

                    <Tooltip
                      contentStyle={{
                        background: "#101b2b",
                        border: "1px solid #243248",
                        borderRadius: "8px",
                      }}
                    />

                    <Legend
                      wrapperStyle={{
                        fontSize: "12px",
                      }}
                    />

                    <Bar
                      dataKey="licit"
                      name="Licit"
                      fill={COLORS.licit}
                      radius={[4, 4, 0, 0]}
                    />

                    <Bar
                      dataKey="illicit"
                      name="Illicit"
                      fill={COLORS.illicit}
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex h-[200px] items-center justify-center text-sm text-slate-500">
                No model comparison data available.
              </div>
            )}
          </ChartCard>
        </>
      )}

      {/* Global Explainability */}
      <section className="min-w-0 space-y-6">
        <div>
          <h2 className="text-xl font-bold text-white">
            Global Explainability
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Comparison of feature importance across machine
            learning models.
          </p>
        </div>

        {featureLoading ? (
          <LoadingCard message="Loading feature importance..." />
        ) : featureError ? (
          <ErrorCard message={featureError} />
        ) : comparisonData.length === 0 ? (
          <LoadingCard message="No feature importance data available." />
        ) : (
          <>
            {/* Summary Cards */}
            <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-3">
              <StatCard
                title="Models Compared"
                value="2"
                subtitle="HistGradientBoosting and Random Forest"
                color="#638cff"
              />

              <StatCard
                title="Features Compared"
                value={comparisonData.length}
                subtitle="Unique features across both Top 15 lists"
                color="#38d6a5"
              />

              <StatCard
                title="Common Features"
                value={commonFeatures.length}
                subtitle="Present in both Top 15 rankings"
                color="#f0b45c"
              />
            </div>

            {/* Feature Importance Comparison */}
            <ChartCard title="Feature Importance Comparison">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <p className="max-w-2xl text-xs leading-relaxed text-slate-400">
                  Permutation importance measured using average
                  precision. Higher values indicate greater impact
                  on model performance.
                </p>

                <span className="rounded-lg border border-[#243248] bg-[#080f1c] px-3 py-1.5 text-xs text-slate-400">
                  Top 15 per model
                </span>
              </div>

              <div className="h-[540px] min-w-0 sm:h-[620px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={comparisonData}
                    layout="vertical"
                    barGap={5}
                    margin={{
                      top: 10,
                      right: 12,
                      left: 0,
                      bottom: 10,
                    }}
                  >
                    <CartesianGrid
                      horizontal={false}
                      strokeDasharray="3 3"
                      stroke="#243248"
                    />

                    <XAxis
                      type="number"
                      stroke="#94a3b8"
                      tick={{ fontSize: 9 }}
                      tickFormatter={(value) =>
                        Number(value).toExponential(1)
                      }
                    />

                    <YAxis
                      type="category"
                      dataKey="feature"
                      width={75}
                      reversed
                      interval={0}
                      stroke="#94a3b8"
                      tick={{
                        fontSize: 10,
                        fill: "#cbd5e1",
                      }}
                    />

                    <Tooltip
                      cursor={{
                        fill: "rgba(99, 140, 255, 0.06)",
                      }}
                      labelFormatter={(label) => `Feature: ${label}`}
                      formatter={(value, name) => [
                        Number(value).toFixed(8),
                        name === "histgradientboosting"
                          ? "HistGradientBoosting"
                          : "Random Forest",
                      ]}
                      contentStyle={{
                        background: "#101b2b",
                        border: "1px solid #243248",
                        borderRadius: "10px",
                        color: "#fff",
                        padding: "12px",
                      }}
                      labelStyle={{
                        color: "#ffffff",
                        fontWeight: 600,
                        marginBottom: "6px",
                      }}
                    />

                    <Legend
                      wrapperStyle={{
                        paddingTop: "15px",
                        fontSize: "11px",
                      }}
                    />

                    <Bar
                      dataKey="histgradientboosting"
                      name="HistGradientBoosting"
                      fill={COLORS.licit}
                      radius={[0, 4, 4, 0]}
                      barSize={11}
                    />

                    <Bar
                      dataKey="random_forest"
                      name="Random Forest"
                      fill={COLORS.accent}
                      radius={[0, 4, 4, 0]}
                      barSize={11}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-4 rounded-lg border border-[#243248] bg-[#080f1c] p-3">
                <p className="text-xs leading-relaxed text-slate-400">
                  <span className="font-semibold text-emerald-400">
                    Note:
                  </span>{" "}
                  The chart displays the union of both models' Top 15
                  features. A value of zero means that the feature
                  was not included in that model's Top 15 ranking;
                  it does not necessarily mean zero importance.
                </p>
              </div>
            </ChartCard>

            {/* Feature Consistency */}
            <ChartCard title="Feature Consistency">
              <div className="mb-5">
                <p className="text-sm text-slate-400">
                  Features identified in the Top 15 by both
                  machine learning models.
                </p>

                <div className="mt-4 flex flex-wrap gap-3">
                  <span className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
                    HistGradientBoosting
                  </span>

                  <span className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-xs text-blue-400">
                    Random Forest
                  </span>
                </div>
              </div>

              {commonFeatures.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No common features found between the two rankings.
                </p>
              ) : (
                <div className="max-w-full overflow-x-auto">
                  <table className="w-full min-w-[600px] text-left">
                    <thead>
                      <tr className="border-b border-[#243248] text-xs uppercase tracking-wider text-slate-500">
                        <th className="px-4 py-3">Feature</th>
                        <th className="px-4 py-3">
                          HistGradientBoosting
                        </th>
                        <th className="px-4 py-3">
                          Random Forest
                        </th>
                        <th className="px-4 py-3">Comparison</th>
                      </tr>
                    </thead>

                    <tbody>
                      {commonFeatures
                        .map((feature) => {
                          const hist =
                            featureData.histgradientboosting.find(
                              (item) => item.feature === feature
                            );

                          const rf =
                            featureData.random_forest.find(
                              (item) => item.feature === feature
                            );

                          return {
                            feature,
                            histImportance:
                              Number(hist?.importance) || 0,
                            rfImportance:
                              Number(rf?.importance) || 0,
                            histRank:
                              featureData.histgradientboosting.findIndex(
                                (item) => item.feature === feature
                              ) + 1,
                            rfRank:
                              featureData.random_forest.findIndex(
                                (item) => item.feature === feature
                              ) + 1,
                          };
                        })
                        .sort(
                          (a, b) =>
                            a.histRank +
                            a.rfRank -
                            (b.histRank + b.rfRank)
                        )
                        .map((item) => (
                          <tr
                            key={item.feature}
                            className="border-b border-[#243248]/70 transition hover:bg-[#18263a]"
                          >
                            <td className="px-4 py-4">
                              <span className="font-mono text-sm font-semibold text-emerald-400">
                                {item.feature}
                              </span>
                            </td>

                            <td className="px-4 py-4">
                              <div className="text-sm text-slate-200">
                                {item.histImportance.toExponential(3)}
                              </div>
                              <span className="text-xs text-slate-500">
                                Rank #{item.histRank}
                              </span>
                            </td>

                            <td className="px-4 py-4">
                              <div className="text-sm text-slate-200">
                                {item.rfImportance.toExponential(3)}
                              </div>
                              <span className="text-xs text-slate-500">
                                Rank #{item.rfRank}
                              </span>
                            </td>

                            <td className="px-4 py-4">
                              <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-xs text-emerald-400">
                                Shared
                              </span>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="mt-5 rounded-lg border border-[#243248] bg-[#080f1c] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-white">
                    Model Agreement
                  </span>

                  <span className="text-xl font-bold text-emerald-400">
                    {commonFeatures.length}/15
                  </span>
                </div>

                <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#243248]">
                  <div
                    className="h-full rounded-full bg-emerald-400 transition-all"
                    style={{
                      width: `${agreementPercentage}%`,
                    }}
                  />
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-500">
                  {commonFeatures.length} feature
                  {commonFeatures.length === 1 ? " is" : "s are"}{" "}
                  shared between the two Top 15 rankings. This
                  indicates partial agreement between the models,
                  but does not establish causality or guarantee
                  predictive relevance on unseen data.
                </p>
              </div>
            </ChartCard>

            {/* Individual Model Rankings */}
            <div className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-2">
              <FeatureRankingCard
                title="HistGradientBoosting — Top 5"
                features={featureData.histgradientboosting}
                color={COLORS.licit}
              />

              <FeatureRankingCard
                title="Random Forest — Top 5"
                features={featureData.random_forest}
                color={COLORS.accent}
              />
            </div>
          </>
        )}
      </section>

      {/* Scientific Interpretation */}
      <section className="min-w-0 space-y-5">
        <div>
          <h2 className="text-xl font-bold text-white">
            Scientific Interpretation
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Methodological analysis and interpretation of
            global model explainability results.
          </p>
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
          <InsightCard
            number="01"
            title="Methodology"
            color="#638cff"
            description="Permutation importance was calculated using average precision. Each feature was evaluated by measuring the decrease in model performance after randomly permuting its values."
          />

          <InsightCard
            number="02"
            title="Model Agreement"
            color="#38d6a5"
            description={`The HistGradientBoosting and Random Forest models share ${commonFeatures.length} features in their respective Top 15 rankings. This indicates partial consistency in the features identified as relevant by both models.`}
          />

          <InsightCard
            number="03"
            title="Feature Importance"
            color="#f0b45c"
            description="Higher permutation importance values indicate that disrupting a feature produces a greater reduction in average precision. Importance values reflect model dependence, not causal relationships."
          />

          <InsightCard
            number="04"
            title="Limitations"
            color="#f05265"
            description="Feature importance depends on the dataset, model, evaluation metric and feature correlations. These results should not be interpreted as proof that individual features cause illicit transactions."
          />
        </div>

        <div className="rounded-xl border border-[#638cff]/20 bg-[#638cff]/5 p-4 sm:p-5">
          <h3 className="font-semibold text-white">
            Research Conclusion
          </h3>

          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            The global explainability analysis provides
            complementary insights into the behavior of
            HistGradientBoosting and Random Forest. The
            identification of shared features suggests partial
            agreement between the models regarding relevant
            predictive information.

            <br /><br />

            However, differences in feature rankings demonstrate
            that model-specific behavior must also be considered.
            These findings support a more transparent evaluation
            of machine learning approaches for blockchain
            transaction classification.
          </p>
        </div>
      </section>
    </div>
  );
}
