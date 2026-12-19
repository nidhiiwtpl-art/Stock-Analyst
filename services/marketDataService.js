import { getStockOHLCV } from "@/services/ohlcvService";
import { calculateIndicators } from "@/engine/indicators";
import { analyzeStock } from "@/engine/analysisEngine";

import {
  validateOHLCV,
  validateIndicators,
} from "@/engine/validationEngine";

export const getStockAnalysisData = async ({
  symbol,
  exchange = "nse",
  from,
  to,
}) => {
  console.log(
    `getStockAnalysisData arguments: ${symbol}, ${exchange}, ${from}, ${to}`
  );

  // 1. Fetch OHLCV data
  const candles = await getStockOHLCV({
    symbol,
    exchange,
    from,
    to,
  });

  // 2. Validate OHLCV data
  const ohlcvValidation = validateOHLCV(candles);

  console.log("OHLCV VALIDATION:", ohlcvValidation);

  if (!ohlcvValidation.isValid) {
    throw new Error(
      `OHLCV validation failed: ${ohlcvValidation.errors.join(", ")}`
    );
  }

  // 3. Use the validated chronological candles
  const validCandles = candles;

  const closes = validCandles.map((candle) => candle.close);

  // 4. Historical data information
  console.log("OHLCV DATA INFORMATION:", {
    totalCandles: candles.length,
    validCandles: validCandles.length,
    firstDate: validCandles[0].date,
    lastDate: validCandles[validCandles.length - 1].date,
    sma200Possible: closes.length >= 200,
    oneYearReturnPossible: closes.length >= 253,
  });

  // 5. Calculate technical indicators
  const indicators = calculateIndicators({
    closes,
    ohlc: validCandles,
  });

  // 6. Validate calculated indicators
  const indicatorValidation = validateIndicators(
    indicators,
    validCandles.length
  );

  console.log("INDICATOR VALIDATION:", indicatorValidation);

  if (!indicatorValidation.isValid) {
    throw new Error(
      `Indicator validation failed: ${indicatorValidation.errors.join(", ")}`
    );
  }

  // 7. Latest candle
  const latestCandle = validCandles[validCandles.length - 1];

  // 8. Generate technical analysis
  const analysis = analyzeStock({
    currentPrice: latestCandle.close,
    indicators,
  });

  // 9. Return analysis
  return {
    symbol: symbol.toUpperCase(),

    price: latestCandle.close,

    indicators,

    score: analysis.score,
    scorebreakdown: analysis.scorebreakdown,
    signal: analysis.signal,

    entryPrice: analysis.entryPrice,
    stopLoss: analysis.stopLoss,
    targetPrice: analysis.targetPrice,

    reasons: analysis.reasons,

    exchange: exchange.toLowerCase(),
    latestCandle,

    dataInfo: {
      candlesAvailable: candles.length,
      validCandles: validCandles.length,
      firstDate: validCandles[0].date,
      lastDate: latestCandle.date,
      ohlcvValidation,
      indicatorValidation,
    },
  };
};