
import { getindianapi } from "@/lib/indianapi";
import { validateFundamentals } from "@/engine/fundamentalValidation";
import { connectDB } from "@/lib/db";
import Fundamental from "@/models/Fundamental";

const FUNDAMENTAL_STATS = [
  "quarter_results",
  "yoy_results",
  "balancesheet",
  "cashflow",
  "ratios",
  "shareholding_pattern_quarterly",
  "shareholding_pattern_yearly",
];

// Fundamental data cache duration: 7 days
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export const getStockFundamentals = async ({ symbol }) => {
  // 1. Validate stock symbol
  if (!symbol || typeof symbol !== "string" || !symbol.trim()) {
    throw new Error("Valid stock symbol is required");
  }

  const stock_name = symbol.trim().toUpperCase();

  // 2. Connect to MongoDB
  await connectDB();

  // 3. Check whether fundamental data already exists
  const existingFundamentals = await Fundamental.findOne({
    symbol: stock_name,
  }).lean();

  // 4. Check cache freshness
  if (existingFundamentals?.fetchedAt) {
    const cacheAge =
      Date.now() - new Date(existingFundamentals.fetchedAt).getTime();

    if (
      cacheAge >= 0 &&
      cacheAge < CACHE_TTL_MS &&
      existingFundamentals.validation?.dataQuality?.availableDatasets > 0
    ) {
      console.log(`FUNDAMENTALS CACHE HIT: ${stock_name}`);

      return {
        symbol: existingFundamentals.symbol,
        data: existingFundamentals.data,
        validation: existingFundamentals.validation,
        fetchErrors: existingFundamentals.fetchErrors,
        fetchedAt: existingFundamentals.fetchedAt,
        cached: true,
      };
    }
  }

  console.log(`FUNDAMENTALS CACHE MISS: ${stock_name}`);

  // 5. Fetch all seven datasets in parallel
  const results = await Promise.allSettled(
    FUNDAMENTAL_STATS.map((stats) =>
      getindianapi("/historical_stats", {
        stock_name,
        stats,
      })
    )
  );

  // 6. Combine API responses
  const fundamentalData = {};
  const fetchErrors = [];

  FUNDAMENTAL_STATS.forEach((stats, index) => {
    const result = results[index];

    if (
      result.status === "fulfilled" &&
      result.value &&
      typeof result.value === "object" &&
      !Array.isArray(result.value)
    ) {
      fundamentalData[stats] = result.value;
    } else {
      // Preserve older data if this particular API request fails
      fundamentalData[stats] =
        existingFundamentals?.data?.[stats] ?? null;

      const errorMessage =
        result.status === "rejected"
          ? result.reason?.message || "Fetch failed"
          : "Invalid API response";

      fetchErrors.push(`${stats}: ${errorMessage}`);
    }
  });

  // 7. Validate combined fundamental data
  const validation = validateFundamentals(fundamentalData);

  console.log("FUNDAMENTAL DATA VALIDATION:", validation);

  // 8. If no usable data exists, use older stored data if available
  if (validation.dataQuality.availableDatasets === 0) {
    if (existingFundamentals) {
      console.log(`USING STALE FUNDAMENTALS: ${stock_name}`);

      return {
        symbol: existingFundamentals.symbol,
        data: existingFundamentals.data,
        validation: existingFundamentals.validation,
        fetchErrors,
        fetchedAt: existingFundamentals.fetchedAt,
        cached: true,
        stale: true,
      };
    }

    throw new Error("Unable to fetch any fundamental datasets");
  }

  // 9. Prepare timestamps
  const fetchedAt = new Date();

  // 10. Save or update MongoDB
  const savedFundamentals = await Fundamental.findOneAndUpdate(
    { symbol: stock_name },
    {
      $set: {
        symbol: stock_name,
        data: fundamentalData,
        validation,
        fetchErrors,
        fetchedAt,
      },
    },
    {
      new: true,
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    }
  );

  console.log("FUNDAMENTALS SAVED:", {
    symbol: savedFundamentals.symbol,
    id: savedFundamentals._id,
    fetchedAt: savedFundamentals.fetchedAt,
  });

  // 11. Return refreshed fundamental data
  return {
    symbol: savedFundamentals.symbol,
    data: savedFundamentals.data,
    validation: savedFundamentals.validation,
    fetchErrors: savedFundamentals.fetchErrors,
    fetchedAt: savedFundamentals.fetchedAt,
    cached: false,
    stale: false,
  };
};
