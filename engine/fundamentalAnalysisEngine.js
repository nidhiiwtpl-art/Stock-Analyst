
const CATEGORY_WEIGHTS = {
  growth: 20,
  profitability: 20,
  financialHealth: 20,
  cashFlow: 15,
  efficiency: 10,
  shareholding: 15,
};

// Safely convert a value into a number
const toNumber = (value) => {
  const number = Number(value);

  return Number.isFinite(number) ? number : null;
};

// Convert period labels such as "Sep 2026" into sortable dates
const parsePeriod = (period) => {
  if (!period || period === "TTM") return null;

  const match = period.match(/^([A-Za-z]{3})\s+(\d{4})$/);

  if (!match) return null;

  const date = new Date(`${match[1]} 01, ${match[2]}`);

  return Number.isNaN(date.getTime()) ? null : date;
};

// Get all valid values for a particular metric
const getMetricSeries = (dataset, metric) => {
  const metricData = dataset?.[metric];

  if (
    !metricData ||
    typeof metricData !== "object" ||
    Array.isArray(metricData)
  ) {
    return [];
  }

  return Object.entries(metricData)
    .map(([period, value]) => ({
      period,
      value: toNumber(value),
      date: parsePeriod(period),
    }))
    .filter((item) => item.value !== null && item.date !== null)
    .sort((a, b) => a.date - b.date);
};

// Get the latest available value for a metric
const getLatestMetric = (dataset, metric) => {
  const series = getMetricSeries(dataset, metric);

  return series.length
    ? series[series.length - 1]
    : null;
};

// Find the value from the same month one year earlier
const getYearOverYearGrowth = (dataset, metric) => {
  const series = getMetricSeries(dataset, metric);

  if (series.length < 2) return null;

  const latest = series[series.length - 1];

  const previousYear = series.find(
    (item) =>
      item.date.getMonth() === latest.date.getMonth() &&
      item.date.getFullYear() === latest.date.getFullYear() - 1
  );

  if (!previousYear || previousYear.value === 0) {
    return null;
  }

  return (
    ((latest.value - previousYear.value) /
      Math.abs(previousYear.value)) *
    100
  );
};

// Convert a metric into a 0-100 score
const scoreByThreshold = (value, thresholds) => {
  if (value === null || !Number.isFinite(value)) {
    return null;
  }

  for (const threshold of thresholds) {
    if (value >= threshold.min) {
      return threshold.score;
    }
  }

  return 0;
};

// Average only the metrics that are available
const averageScores = (scores) => {
  const availableScores = scores.filter(
    (score) => score !== null
  );

  if (availableScores.length === 0) return null;

  return Number(
    (
      availableScores.reduce((sum, score) => sum + score, 0) /
      availableScores.length
    ).toFixed(2)
  );
};

// Calculate growth score
const getGrowthScore = (growth) =>
  scoreByThreshold(growth, [
    { min: 20, score: 100 },
    { min: 10, score: 80 },
    { min: 5, score: 65 },
    { min: 0, score: 50 },
    { min: -10, score: 25 },
  ]);

// Calculate profitability score
const getOPMScore = (opm) =>
  scoreByThreshold(opm, [
    { min: 20, score: 100 },
    { min: 15, score: 80 },
    { min: 10, score: 65 },
    { min: 5, score: 45 },
  ]);

const getROCEScore = (roce) =>
  scoreByThreshold(roce, [
    { min: 20, score: 100 },
    { min: 15, score: 80 },
    { min: 10, score: 65 },
    { min: 5, score: 40 },
  ]);

// Calculate debt/equity score
const getDebtEquityScore = (debtEquity) => {
  if (debtEquity === null || debtEquity < 0) return null;

  if (debtEquity <= 0.3) return 100;
  if (debtEquity <= 0.5) return 85;
  if (debtEquity <= 1) return 65;
  if (debtEquity <= 2) return 40;

  return 15;
};

// Cash flow scoring
const getCashFlowScore = (value) => {
  if (value === null) return null;

  return value > 0 ? 70 : 15;
};

const getCashConversionScore = (value) =>
  scoreByThreshold(value, [
    { min: 100, score: 100 },
    { min: 80, score: 80 },
    { min: 60, score: 60 },
    { min: 40, score: 40 },
  ]);

// Efficiency scoring
const getCCSScore = (days) => {
  if (days === null) return null;

  if (days <= 30) return 100;
  if (days <= 60) return 80;
  if (days <= 90) return 60;
  if (days <= 120) return 40;

  return 20;
};

const getDebtorDaysScore = (days) => {
  if (days === null || days < 0) return null;

  if (days <= 30) return 90;
  if (days <= 60) return 70;
  if (days <= 90) return 50;

  return 30;
};

// Shareholding trend scoring
const getHoldingTrendScore = (change) => {
  if (change === null) return null;

  if (change >= 0.5) return 100;
  if (change >= 0) return 80;
  if (change >= -0.5) return 60;
  if (change >= -1) return 40;

  return 20;
};

// Calculate change between latest and previous holding percentages
const getHoldingChange = (dataset, metric) => {
  const series = getMetricSeries(dataset, metric);

  if (series.length < 2) return null;

  const latest = series[series.length - 1];
  const previous = series[series.length - 2];

  // Only compare consecutive reporting periods
  const monthDifference =
    (latest.date.getFullYear() - previous.date.getFullYear()) * 12 +
    latest.date.getMonth() -
    previous.date.getMonth();

  if (monthDifference <= 0 || monthDifference > 6) {
    return null;
  }

  return latest.value - previous.value;
};

// Build a category result
const buildCategory = (scores, metrics) => ({
  score: averageScores(scores),
  metrics,
});

// Main fundamental analysis function
export const analyzeFundamentals = (fundamentalInput) => {
  // Accept either the raw data object or the complete service response
  const data = fundamentalInput?.data ?? fundamentalInput;

  if (!data || typeof data !== "object") {
    throw new Error("Valid fundamental data is required");
  }

  const quarterResults = data.quarter_results;
  const yearlyResults = data.yoy_results;
  const balanceSheet = data.balancesheet;
  const cashFlow = data.cashflow;
  const ratios = data.ratios;
  const quarterlyShareholding =
    data.shareholding_pattern_quarterly;

  // --------------------------------------------------
  // 1. GROWTH
  // --------------------------------------------------

  const quarterlySalesGrowth = getYearOverYearGrowth(
    quarterResults,
    "Sales"
  );

  const yearlySalesGrowth =
    getLatestMetric(yearlyResults, "Sales growth")?.value ?? null;

  const salesGrowth =
    quarterlySalesGrowth ?? yearlySalesGrowth;

  const netProfitGrowth = getYearOverYearGrowth(
    quarterResults,
    "Net Profit"
  );

  const growth = buildCategory(
    [
      getGrowthScore(salesGrowth),
      getGrowthScore(netProfitGrowth),
    ],
    {
      salesGrowth,
      netProfitGrowth,
    }
  );

  // --------------------------------------------------
  // 2. PROFITABILITY
  // --------------------------------------------------

  const opm =
    getLatestMetric(quarterResults, "OPM %")?.value ??
    getLatestMetric(yearlyResults, "OPM %")?.value ??
    null;

  const roce = getLatestMetric(ratios, "ROCE %")?.value ?? null;

  const profitability = buildCategory(
    [
      getOPMScore(opm),
      getROCEScore(roce),
    ],
    {
      operatingProfitMargin: opm,
      roce,
    }
  );

  // --------------------------------------------------
  // 3. FINANCIAL HEALTH
  // --------------------------------------------------

  const borrowings =
    getLatestMetric(balanceSheet, "Borrowings")?.value ?? null;

  const equityCapital =
    getLatestMetric(balanceSheet, "Equity Capital")?.value ?? null;

  const reserves =
    getLatestMetric(balanceSheet, "Reserves")?.value ?? null;

  let debtEquity = null;

  if (
    borrowings !== null &&
    equityCapital !== null &&
    reserves !== null
  ) {
    const totalEquity = equityCapital + reserves;

    if (totalEquity > 0) {
      debtEquity = borrowings / totalEquity;
    }
  }

  const financialHealth = buildCategory(
    [getDebtEquityScore(debtEquity)],
    {
      borrowings,
      equityCapital,
      reserves,
      debtEquity,
    }
  );

  // --------------------------------------------------
  // 4. CASH FLOW
  // --------------------------------------------------

  const operatingCashFlow =
    getLatestMetric(
      cashFlow,
      "Cash from Operating Activity"
    )?.value ?? null;

  const freeCashFlow =
    getLatestMetric(cashFlow, "Free Cash Flow")?.value ?? null;

  const cashConversionMetric = Object.keys(cashFlow ?? {}).find(
    (key) => key.startsWith("CFO/EBITDA")
  );

  const cashConversion =
    cashConversionMetric
      ? getLatestMetric(cashFlow, cashConversionMetric)?.value
      : null;

  const cashFlowAnalysis = buildCategory(
    [
      getCashFlowScore(operatingCashFlow),
      getCashFlowScore(freeCashFlow),
      getCashConversionScore(cashConversion),
    ],
    {
      operatingCashFlow,
      freeCashFlow,
      cashConversion,
    }
  );

  // --------------------------------------------------
  // 5. EFFICIENCY
  // --------------------------------------------------

  const cashConversionCycle =
    getLatestMetric(ratios, "Cash Conversion Cycle")?.value ?? null;

  const debtorDays =
    getLatestMetric(ratios, "Debtor Days")?.value ?? null;

  const efficiency = buildCategory(
    [
      getCCSScore(cashConversionCycle),
      getDebtorDaysScore(debtorDays),
    ],
    {
      cashConversionCycle,
      debtorDays,
    }
  );

  // --------------------------------------------------
  // 6. SHAREHOLDING
  // --------------------------------------------------

  const promoterChange = getHoldingChange(
    quarterlyShareholding,
    "Promoters"
  );

  const fiiChange = getHoldingChange(
    quarterlyShareholding,
    "FIIs"
  );

  const diiChange = getHoldingChange(
    quarterlyShareholding,
    "DIIs"
  );

  const institutionalChange =
    fiiChange !== null && diiChange !== null
      ? fiiChange + diiChange
      : null;

  const shareholding = buildCategory(
    [
      getHoldingTrendScore(promoterChange),
      getHoldingTrendScore(institutionalChange),
    ],
    {
      promoterChange,
      fiiChange,
      diiChange,
      institutionalChange,
    }
  );

  // --------------------------------------------------
  // 7. OVERALL FUNDAMENTAL SCORE
  // --------------------------------------------------

  const categories = {
    growth,
    profitability,
    financialHealth,
    cashFlow: cashFlowAnalysis,
    efficiency,
    shareholding,
  };

  let weightedScore = 0;
  let availableWeight = 0;

  for (const [category, result] of Object.entries(categories)) {
    const categoryScore = result.score;
    const weight = CATEGORY_WEIGHTS[category];

    if (categoryScore !== null) {
      weightedScore += categoryScore * weight;
      availableWeight += weight;
    }
  }

  const fundamentalScore =
    availableWeight > 0
      ? Number((weightedScore / availableWeight).toFixed(2))
      : null;

  const scoreCoverage = availableWeight;

  // --------------------------------------------------
  // 8. FUNDAMENTAL OUTLOOK
  // --------------------------------------------------

  let outlook = "INSUFFICIENT DATA";

  if (fundamentalScore !== null) {
    if (scoreCoverage < 40) {
      outlook = "INSUFFICIENT DATA";
    } else if (fundamentalScore >= 70) {
      outlook = "STRONG";
    } else if (fundamentalScore >= 55) {
      outlook = "POSITIVE";
    } else if (fundamentalScore >= 45) {
      outlook = "NEUTRAL";
    } else if (fundamentalScore >= 30) {
      outlook = "WEAK";
    } else {
      outlook = "POOR";
    }
  }

  // --------------------------------------------------
  // 9. REASONS
  // --------------------------------------------------

  const reasons = [];

  if (salesGrowth !== null) {
    reasons.push(
      `Sales growth: ${salesGrowth.toFixed(2)}%`
    );
  }

  if (netProfitGrowth !== null) {
    reasons.push(
      `Net profit growth: ${netProfitGrowth.toFixed(2)}%`
    );
  }

  if (opm !== null) {
    reasons.push(`Operating profit margin: ${opm}%`);
  }

  if (roce !== null) {
    reasons.push(`ROCE: ${roce}%`);
  }

  if (debtEquity !== null) {
    reasons.push(`Debt/equity: ${debtEquity.toFixed(2)}`);
  }

  if (operatingCashFlow !== null) {
    reasons.push(`Operating cash flow: ${operatingCashFlow}`);
  }

  if (freeCashFlow !== null) {
    reasons.push(`Free cash flow: ${freeCashFlow}`);
  }

  if (promoterChange !== null) {
    reasons.push(
      `Promoter holding change: ${promoterChange.toFixed(2)} percentage points`
    );
  }

  return {
    fundamentalScore,
    outlook,
    scoreCoverage,
    availableWeight,
    categories,
    reasons,
  };
};
