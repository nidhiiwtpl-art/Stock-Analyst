const REQUIRED_DATASETS = [
  "quarter_results",
  "yoy_results",
  "balancesheet",
  "cashflow",
  "ratios",
  "shareholding_pattern_quarterly",
  "shareholding_pattern_yearly",
];

// Metrics that represent percentages and should normally be between 0 and 100.
const PERCENTAGE_METRICS = [
  "YoY Sales growth",
  "OPM %",
  "Tax %",
  "Dividend Payout %",
  "ROCE %",
  "Promoters",
  "FIIs",
  "DIIs",
  "Government",
  "Public",
];

// Returns true only for finite numeric values.
const isValidNumber = (value) => {
  return typeof value === "number" && Number.isFinite(value);
};

// Checks whether a period label looks like a valid reporting period.
// Examples: "Sep 2026", "Mar 2026", "TTM".
const isValidPeriod = (period) => {
  if (period === "TTM") return true;

  if (typeof period !== "string") return false;

  return /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4}$/.test(
    period,
  );
};

// Finds the latest reporting period from a metric's period-value object.
const getLatestPeriod = (periodData) => {
  if (!periodData || typeof periodData !== "object") {
    return null;
  }

  const periods = Object.keys(periodData).filter(
    (period) => period !== "TTM" && isValidPeriod(period),
  );

  if (periods.length === 0) return null;

  return periods
    .sort((a, b) => {
      const dateA = new Date(`${a} 01`);
      const dateB = new Date(`${b} 01`);

      return dateA - dateB;
    })
    .at(-1);
};

// Validates the structure and values of one dataset.
const validateDataset = (datasetName, dataset, errors, warnings) => {
  if (!dataset || typeof dataset !== "object" || Array.isArray(dataset)) {
    errors.push(`${datasetName} must be an object`);
    return {
      metricCount: 0,
      periodCount: 0,
    };
  }

  const metricNames = Object.keys(dataset);

  if (metricNames.length === 0) {
    warnings.push(`${datasetName} contains no metrics`);

    return {
      metricCount: 0,
      periodCount: 0,
    };
  }

  let periodCount = 0;

  for (const metricName of metricNames) {
    const periodData = dataset[metricName];

    if (
      !periodData ||
      typeof periodData !== "object" ||
      Array.isArray(periodData)
    ) {
      errors.push(
        `${datasetName}: ${metricName} must contain period-value data`,
      );
      continue;
    }

    const periods = Object.keys(periodData);

    if (periods.length === 0) {
      warnings.push(`${datasetName}: ${metricName} has no reporting periods`);
      continue;
    }

    for (const period of periods) {
      const value = periodData[period];

      if (!isValidPeriod(period)) {
        errors.push(
          `${datasetName}: invalid reporting period "${period}" in ${metricName}`,
        );
        continue;
      }

      if (!isValidNumber(value)) {
        errors.push(
          `${datasetName}: ${metricName} has an invalid value for ${period}`,
        );
        continue;
      }

      periodCount++;

      // Most financial statement values should not be negative.
      // These metrics are excluded because negative values can be valid.
      const canBeNegative =
        metricName === "Cash from Investing Activity" ||
        metricName === "Cash from Financing Activity" ||
        metricName === "Net Cash Flow" ||
        metricName === "Free Cash Flow" ||
        metricName === "Cash Conversion Cycle" ||
        metricName === "Working Capital Days" ||
        metricName === "Sales growth" ||
        metricName === "YoY Sales growth";

      if (!canBeNegative && value < 0) {
        warnings.push(
          `${datasetName}: ${metricName} has a negative value for ${period}`,
        );
      }

      // Percentage values should remain within 0–100.
      // Cash conversion ratios can exceed 100%, so they are not
      // included in this percentage validation.
      if (
        PERCENTAGE_METRICS.includes(metricName) &&
        (value < 0 || value > 100)
      ) {
        errors.push(
          `${datasetName}: ${metricName} must be between 0 and 100 (${period})`,
        );
      }
    }
  }

  return {
    metricCount: metricNames.length,
    periodCount,
  };
};

// Checks whether total assets and total liabilities match.
const validateBalanceSheet = (balanceSheet, errors, warnings) => {
  const totalAssets = balanceSheet?.["Total Assets"];
  const totalLiabilities = balanceSheet?.["Total Liabilities"];

  if (!totalAssets || !totalLiabilities) {
    warnings.push(
      "Balance sheet equation could not be checked because totals are missing",
    );
    return;
  }

  const commonPeriods = Object.keys(totalAssets).filter(
    (period) =>
      isValidNumber(totalAssets[period]) &&
      isValidNumber(totalLiabilities[period]),
  );

  if (commonPeriods.length === 0) {
    warnings.push(
      "Balance sheet has no common periods for assets and liabilities comparison",
    );
    return;
  }

  for (const period of commonPeriods) {
    const assets = totalAssets[period];
    const liabilities = totalLiabilities[period];

    // Allow a small rounding difference.
    const tolerance = Math.max(1, Math.abs(assets) * 0.01);

    if (Math.abs(assets - liabilities) > tolerance) {
      errors.push(
        `Balance sheet mismatch for ${period}: assets (${assets}) and liabilities (${liabilities}) do not match`,
      );
    }
  }
};

// Checks whether operating profit margin is reasonably consistent
// with operating profit divided by sales.
const validateOperatingMargin = (dataset, datasetName, errors, warnings) => {
  const sales = dataset?.Sales;
  const operatingProfit = dataset?.["Operating Profit"];
  const operatingMargin = dataset?.["OPM %"];

  if (!sales || !operatingProfit || !operatingMargin) {
    warnings.push(
      `${datasetName}: operating margin consistency could not be checked`,
    );
    return;
  }

  const commonPeriods = Object.keys(sales).filter(
    (period) =>
      isValidNumber(sales[period]) &&
      isValidNumber(operatingProfit[period]) &&
      isValidNumber(operatingMargin[period]) &&
      sales[period] !== 0,
  );

  for (const period of commonPeriods) {
    const calculatedMargin = (operatingProfit[period] / sales[period]) * 100;

    const reportedMargin = operatingMargin[period];

    // Provider margin is rounded to whole percentages.
    if (Math.abs(calculatedMargin - reportedMargin) > 1.5) {
      warnings.push(
        `${datasetName}: reported OPM differs from calculated OPM for ${period}`,
      );
    }
  }
};

// Checks whether ownership percentages approximately add up to 100%.
const validateShareholding = (dataset, datasetName, warnings) => {
  const shareholderGroups = [
    "Promoters",
    "FIIs",
    "DIIs",
    "Government",
    "Public",
  ];

  const availableGroups = shareholderGroups.filter((group) => dataset?.[group]);

  if (availableGroups.length !== shareholderGroups.length) {
    warnings.push(`${datasetName}: some shareholder categories are missing`);
  }

  if (availableGroups.length === 0) return;

  const commonPeriods = Object.keys(dataset[availableGroups[0]]).filter(
    (period) =>
      availableGroups.every((group) => isValidNumber(dataset[group]?.[period])),
  );

  for (const period of commonPeriods) {
    const total = availableGroups.reduce(
      (sum, group) => sum + dataset[group][period],
      0,
    );

    // Small tolerance for rounding differences.
    if (Math.abs(total - 100) > 1) {
      warnings.push(
        `${datasetName}: shareholder percentages total ${total.toFixed(2)}% for ${period}, not approximately 100%`,
      );
    }
  }
};

// Main fundamental validation function.
export const validateFundamentals = (fundamentalData = {}) => {
  const errors = [];
  const warnings = [];

  const dataQuality = {
    availableDatasets: 0,
    missingDatasets: [],
    datasetDetails: {},
  };

  if (
    !fundamentalData ||
    typeof fundamentalData !== "object" ||
    Array.isArray(fundamentalData)
  ) {
    return {
      isValid: false,
      errors: ["Fundamental data must be an object"],
      warnings: [],
      dataQuality,
    };
  }

  // 1. Validate each of the seven datasets.
  for (const datasetName of REQUIRED_DATASETS) {
    const dataset = fundamentalData[datasetName];

    if (dataset === undefined || dataset === null) {
      dataQuality.missingDatasets.push(datasetName);

      warnings.push(`${datasetName} data is unavailable`);

      continue;
    }

    dataQuality.availableDatasets++;

    dataQuality.datasetDetails[datasetName] = validateDataset(
      datasetName,
      dataset,
      errors,
      warnings,
    );
  }

  // 2. Financial consistency checks.
  if (fundamentalData.balancesheet) {
    validateBalanceSheet(fundamentalData.balancesheet, errors, warnings);
  }

  // 3. Operating margin consistency checks.
  if (fundamentalData.quarter_results) {
    validateOperatingMargin(
      fundamentalData.quarter_results,
      "quarter_results",
      errors,
      warnings,
    );
  }

  if (fundamentalData.yoy_results) {
    validateOperatingMargin(
      fundamentalData.yoy_results,
      "yoy_results",
      errors,
      warnings,
    );
  }

  // 4. Shareholding consistency checks.
  if (fundamentalData.shareholding_pattern_quarterly) {
    validateShareholding(
      fundamentalData.shareholding_pattern_quarterly,
      "shareholding_pattern_quarterly",
      warnings,
    );
  }

  if (fundamentalData.shareholding_pattern_yearly) {
    validateShareholding(
      fundamentalData.shareholding_pattern_yearly,
      "shareholding_pattern_yearly",
      warnings,
    );
  }

  // 5. Check whether enough categories are available.
  if (dataQuality.availableDatasets === 0) {
    errors.push("No fundamental datasets are available");
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    dataQuality,
  };
};
