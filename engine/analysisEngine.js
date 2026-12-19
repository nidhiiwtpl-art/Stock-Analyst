/*
|--------------------------------------------------------------------------
| STOCK ANALYSIS ENGINE - SCORING LOGIC
|--------------------------------------------------------------------------
|
| PURPOSE:
| Analyze a stock using technical indicators and generate an initial
| technical outlook: BUY WATCH, HOLD/WAIT, or AVOID/REVIEW.
|
| SCORING SYSTEM:
| Five technical factors contribute to the overall score.
|
| Factor                         Bullish    Bearish    Neutral
| ----------------------------------------------------------------
| 1. Price vs SMA20                +1         -1          0
| 2. SMA20 vs SMA50                +1         -1          0
| 3. Price vs SMA200               +1         -1          0
| 4. RSI14 momentum                +1         -1          0
| 5. MACD histogram                 +1         -1          0
|
| RSI RULES:
| - RSI > 70: Overbought; score 0 (monitor reversal risk).
| - RSI < 30: Oversold; score 0 (monitor recovery possibility).
| - RSI > 50 and <= 70: Bullish momentum (+1).
| - RSI >= 30 and < 50: Bearish momentum (-1).
| - RSI = 50: Neutral (0).
|
| MACD RULES:
| - Histogram > 0: Bullish momentum (+1).
| - Histogram < 0: Bearish momentum (-1).
| - Histogram = 0: Neutral (0).
|
| SCORE RANGE:
| - Maximum possible score: +5.
| - Minimum possible score: -5.
|
| SCORE COVERAGE:
| Measures how many of the five scoring factors have valid data.
|
| scoreCoverage = (availableFactors / 5) * 100
|
| NORMALIZED SCORE:
| Normalizes the raw score based on the number of available factors.
|
| normalizedScore = score / availableFactors
|
| SIGNAL GENERATION:
| A directional signal requires at least 3 available scoring factors.
|
| Condition                              Signal
| ------------------------------------------------
| normalizedScore >= +0.50              BUY WATCH
| normalizedScore <= -0.50              AVOID/REVIEW
| Otherwise                             HOLD/WAIT
|
| If fewer than 3 factors are available, the signal remains HOLD/WAIT.
|
| ADDITIONAL OBSERVATIONS (DO NOT AFFECT SCORE):
| - EMA12 vs EMA26: Short-term momentum observation.
| - ATR14: Average True Range and price movement.
| - Annualized volatility: Historical price fluctuation.
|
| IMPORTANT:
| These are initial technical scoring rules, not validated trading
| strategies. The thresholds require historical backtesting.
|
|--------------------------------------------------------------------------
*/


export const analyzeStock = ({ currentPrice, indicators }) => {
  if (!Number.isFinite(currentPrice) || currentPrice <= 0) {
    throw new Error("Valid current price is required");
  }

  if (!indicators) {
    throw new Error("Indicator data is required");
  }

  const { movingAverages, momentum, volatility } = indicators;

  if (!movingAverages || !momentum) {
    throw new Error("Moving average and momentum data is required");
  }

  let score = 0;
  let availableFactors = 0;

  const scorebreakdown = {
    priceabovesma20: 0,
    sma20abovesma50: 0,
    priceabovesma200: 0,
    rsiMomentum: 0,
    macdMomentum: 0,
  };

  const reasons = [];

  // Helper: Record a scoring factor
  const addFactor = (key, value, reason) => {
    scorebreakdown[key] = value;
    score += value;
    availableFactors++;
    reasons.push(reason);
  };

  // --------------------------------
  // 1. Price vs SMA20
  // --------------------------------

  const { sma20, sma50, sma200 } = movingAverages;

  if (Number.isFinite(sma20)) {
    if (currentPrice > sma20) {
      addFactor("priceabovesma20", 1, "Price is above SMA20 (bullish)");
    } else if (currentPrice < sma20) {
      addFactor("priceabovesma20", -1, "Price is below SMA20 (bearish)");
    } else {
      addFactor("priceabovesma20", 0, "Price is equal to SMA20 (neutral)");
    }
  } else {
    reasons.push("SMA20 unavailable");
  }

  // --------------------------------
  // 2. SMA20 vs SMA50
  // --------------------------------

  if (Number.isFinite(sma20) && Number.isFinite(sma50)) {
    if (sma20 > sma50) {
      addFactor("sma20abovesma50", 1, "SMA20 is above SMA50 (bullish)");
    } else if (sma20 < sma50) {
      addFactor("sma20abovesma50", -1, "SMA20 is below SMA50 (bearish)");
    } else {
      addFactor("sma20abovesma50", 0, "SMA20 equals SMA50 (neutral)");
    }
  } else {
    reasons.push("SMA20/SMA50 comparison unavailable");
  }

  // --------------------------------
  // 3. Price vs SMA200
  // --------------------------------

  if (Number.isFinite(sma200)) {
    if (currentPrice > sma200) {
      addFactor("priceabovesma200", 1, "Price is above SMA200 (long-term bullish)");
    } else if (currentPrice < sma200) {
      addFactor("priceabovesma200", -1, "Price is below SMA200 (long-term bearish)");
    } else {
      addFactor("priceabovesma200", 0, "Price equals SMA200 (neutral)");
    }
  } else {
    reasons.push("SMA200 unavailable");
  }

  // --------------------------------
  // 4. RSI momentum
  // --------------------------------

  const rsi = momentum.rsi14;

  if (Number.isFinite(rsi) && rsi >= 0 && rsi <= 100) {
    if (rsi > 70) {
      addFactor("rsiMomentum", 0, "RSI is overbought; reversal risk should be monitored");
    } else if (rsi < 30) {
      addFactor("rsiMomentum", 0, "RSI is oversold; possible recovery should be monitored");
    } else if (rsi > 50) {
      addFactor("rsiMomentum", 1, "RSI indicates positive momentum");
    } else if (rsi < 50) {
      addFactor("rsiMomentum", -1, "RSI indicates negative momentum");
    } else {
      addFactor("rsiMomentum", 0, "RSI indicates neutral momentum");
    }
  } else {
    reasons.push("RSI data unavailable or invalid");
  }

  // --------------------------------
  // 5. MACD momentum
  // --------------------------------

  const macd = momentum.macd;

  if (Number.isFinite(macd?.histogram)) {
    if (macd.histogram > 0) {
      addFactor("macdMomentum", 1, "MACD histogram is positive (bullish momentum)");
    } else if (macd.histogram < 0) {
      addFactor("macdMomentum", -1, "MACD histogram is negative (bearish momentum)");
    } else {
      addFactor("macdMomentum", 0, "MACD histogram is neutral");
    }
  } else {
    reasons.push("MACD data unavailable");
  }

  // --------------------------------
  // 6. Score coverage and normalized score
  // --------------------------------

  const totalFactors = 5;

  const scoreCoverage = Number(
    ((availableFactors / totalFactors) * 100).toFixed(2)
  );

  const normalizedScore =
    availableFactors > 0
      ? Number((score / availableFactors).toFixed(2))
      : 0;

  // --------------------------------
  // 7. Additional observations
  // --------------------------------

  if (Number.isFinite(volatility?.atr14)) {
    reasons.push(`ATR14 is ${volatility.atr14}`);
  }

  if (Number.isFinite(volatility?.annualizedVolatility)) {
    reasons.push(
      `Annualized volatility is ${volatility.annualizedVolatility}%`
    );
  }

  if (Number.isFinite(movingAverages.ema12) &&
      Number.isFinite(movingAverages.ema26)) {
    if (movingAverages.ema12 > movingAverages.ema26) {
      reasons.push("EMA12 is above EMA26 (positive short-term momentum)");
    } else if (movingAverages.ema12 < movingAverages.ema26) {
      reasons.push("EMA12 is below EMA26 (negative short-term momentum)");
    }
  }

  // --------------------------------
  // 8. Generate technical signal
  // --------------------------------

  let signal = "HOLD/WAIT";

  if (availableFactors >= 3) {
    if (normalizedScore >= 0.5) {
      signal = "BUY WATCH";
    } else if (normalizedScore <= -0.5) {
      signal = "AVOID/REVIEW";
    }
  } else {
    reasons.push("Insufficient indicator coverage for a directional signal");
  }

  // --------------------------------
  // 9. Return analysis
  // --------------------------------

  return {
    price: currentPrice,
    indicators,
    score,
    scorebreakdown,
    scoreCoverage,
    normalizedScore,
    availableFactors,
    signal,

    entryPrice: null,
    stopLoss: null,
    targetPrice: null,

    reasons,
    analysedAt: new Date(),
  };
};