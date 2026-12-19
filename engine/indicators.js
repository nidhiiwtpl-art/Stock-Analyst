
// Indicator Purpose
// SMA: Average price over a period
// EMA: More weight to recent prices
// RSI: Momentum and overbought/oversold conditions
// MACD: Trend and momentum
// Volatility: How much the stock price fluctuates
// Returns: Price performance over different periods

import {
  SMA,
  EMA,
  RSI,
  MACD,
  BollingerBands,
  ATR
} from "technicalindicators";

// Get the latest value from an indicator's result array
const latest = (values) => {
  return values.length ? values[values.length - 1] : null;
};

// Calculate percentage returns
const calculateReturns = (prices, periods) => {
  const currentPrice = latest(prices);

  if (currentPrice === null) return null;

  const results = {};

  for (const [label, lookback] of Object.entries(periods)) {
    // A lookback of 21 trading sessions needs 22 prices
    if (prices.length <= lookback) {
      results[label] = null;
      continue;
    }

    const previousPrice = prices[prices.length - 1 - lookback];

    results[label] = Number(
      (((currentPrice - previousPrice) / previousPrice) * 100).toFixed(2)
    );
  }

  return results;
};

// Calculate daily percentage returns
const calculateDailyReturns = (prices) => {
  const returns = [];

  for (let i = 1; i < prices.length; i++) {
    const dailyReturn =
      ((prices[i] - prices[i - 1]) / prices[i - 1]) * 100;

    returns.push(dailyReturn);
  }

  return returns;
};

// Calculate standard deviation of daily returns
const calculateVolatility = (prices, period = 20) => {
  const dailyReturns = calculateDailyReturns(prices);

  if (dailyReturns.length < period) {
    return {
      daily: null,
      annualized: null
    };
  }

  const recentReturns = dailyReturns.slice(-period);

  const mean =
    recentReturns.reduce((sum, value) => sum + value, 0) / period;

  const squaredDifferences = recentReturns.map(
    (value) => Math.pow(value - mean, 2)
  );

  // Sample standard deviation
  const variance =
    squaredDifferences.reduce((sum, value) => sum + value, 0) /
    (period - 1);

  const dailyVolatility = Math.sqrt(variance);

  return {
    daily: Number(dailyVolatility.toFixed(2)),
    annualized: Number(
      (dailyVolatility * Math.sqrt(252)).toFixed(2)
    )
  };
};

// Main indicator calculation function
export const calculateIndicators = ({ closes, ohlc = [] }) => {

  // Convert values into numbers and remove invalid prices
  const prices = closes
    .map(Number)
    .filter((price) => Number.isFinite(price) && price > 0);

  if (prices.length === 0) {
    throw new Error("No valid closing prices provided");
  }

  // SMA
  const sma20 = SMA.calculate({
    period: 20,
    values: prices
  });

  const sma50 = SMA.calculate({
    period: 50,
    values: prices
  });

  const sma200 = SMA.calculate({
    period: 200,
    values: prices
  });

  // EMA
  const ema12 = EMA.calculate({
    period: 12,
    values: prices
  });

  const ema26 = EMA.calculate({
    period: 26,
    values: prices
  });

  // RSI
  const rsi14 = RSI.calculate({
    period: 14,
    values: prices
  });

  // MACD
  const macd = MACD.calculate({
    values: prices,
    fastPeriod: 12,
    slowPeriod: 26,
    signalPeriod: 9,
    SimpleMAOscillator: false,
    SimpleMASignal: false
  });

  // Bollinger Bands
  const bollinger = BollingerBands.calculate({
    period: 20,
    values: prices,
    stdDev: 2
  });

  // Returns
  const returns = calculateReturns(prices, {
    oneMonth: 21,
    threeMonths: 63,
    sixMonths: 126,
    oneYear: 252
  });

  // Volatility
  const volatility = calculateVolatility(prices, 20);

  // ATR requires OHLC data from TejHQ
  const validOhlc = ohlc.filter((candle) =>
    Number.isFinite(Number(candle.high)) &&
    Number.isFinite(Number(candle.low)) &&
    Number.isFinite(Number(candle.close))
  );

  let atr14 = null;

  if (validOhlc.length >= 14) {
    const atrValues = ATR.calculate({
      high: validOhlc.map((candle) => Number(candle.high)),
      low: validOhlc.map((candle) => Number(candle.low)),
      close: validOhlc.map((candle) => Number(candle.close)),
      period: 14
    });

    atr14 = latest(atrValues);
  }

  const latestMACD = latest(macd);
  const latestBollinger = latest(bollinger);

  // DEBUG: Verify input data and indicator calculations
  console.log("INDICATOR DEBUG:", {
    inputCloses: closes.length,
    validPrices: prices.length,
    sma200Results: sma200.length,
    sma200Latest: latest(sma200),
    threeMonthReturn: returns.threeMonths,
    sixMonthReturn: returns.sixMonths,
    oneYearReturn: returns.oneYear
  });

  return {
    movingAverages: {
      sma20: latest(sma20),
      sma50: latest(sma50),
      sma200: latest(sma200),
      ema12: latest(ema12),
      ema26: latest(ema26)
    },

    momentum: {
      rsi14: latest(rsi14),
      macd: latestMACD
        ? {
            line: latestMACD.MACD,
            signal: latestMACD.signal,
            histogram: latestMACD.histogram
          }
        : null
    },

    volatility: {
      bollingerBands: latestBollinger,
      atr14: atr14 === null ? null : Number(atr14.toFixed(2)),
      dailyVolatility: volatility.daily,
      annualizedVolatility: volatility.annualized
    },

    returns
  };
};
