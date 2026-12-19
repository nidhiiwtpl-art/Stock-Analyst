// Condition	Bullish	Bearish
// Price above/below SMA20	+1	-1
// SMA20 above/below SMA50	+1	-1
// RSI momentum	+1	-1


// Maximum score: +3.
// Minimum score: -3.

// Signal mapping:
// Score	Signal
// +2 to +3	BUY WATCH
// -1 to +1	HOLD/WAIT
// -2 to -3	AVOID/REVIEW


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

  const scorebreakdown = {
    priceabovesma20: 0,
    sma20abovesma50: 0,
    rsiMomentum: 0,
  };

  const reasons = [];

  // --------------------------------
  // 1. Price compared with SMA 20
  // --------------------------------

  const { sma20, sma50 } = movingAverages;

  if (Number.isFinite(sma20)) {
    if (currentPrice > sma20) {
      scorebreakdown.priceabovesma20 = 1;
      reasons.push("Price is above SMA 20");
    } else if (currentPrice < sma20) {
      scorebreakdown.priceabovesma20 = -1;
      reasons.push("Price is below SMA 20");
    } else {
      reasons.push("Price is equal to SMA 20");
    }
  } else {
    reasons.push("SMA 20 data is unavailable");
  }

  score += scorebreakdown.priceabovesma20;

  // --------------------------------
  // 2. SMA 20 compared with SMA 50
  // --------------------------------

  if (Number.isFinite(sma20) && Number.isFinite(sma50)) {
    if (sma20 > sma50) {
      scorebreakdown.sma20abovesma50 = 1;
      reasons.push("SMA 20 is above SMA 50");
    } else if (sma20 < sma50) {
      scorebreakdown.sma20abovesma50 = -1;
      reasons.push("SMA 20 is below SMA 50");
    } else {
      reasons.push("SMA 20 and SMA 50 are equal");
    }
  } else {
    reasons.push("SMA 20 or SMA 50 data is unavailable");
  }

  score += scorebreakdown.sma20abovesma50;

  // --------------------------------
  // 3. RSI momentum analysis
  // --------------------------------

  const rsi = momentum.rsi14;

  if (Number.isFinite(rsi)) {
    if (rsi > 70) {
      reasons.push("RSI is in the overbought zone");
    } else if (rsi < 30) {
      reasons.push("RSI is in the oversold zone");
    } else if (rsi > 50) {
      scorebreakdown.rsiMomentum = 1;
      reasons.push("RSI indicates positive momentum");
    } else if (rsi < 50) {
      scorebreakdown.rsiMomentum = -1;
      reasons.push("RSI indicates negative momentum");
    } else {
      reasons.push("RSI indicates neutral momentum");
    }
  } else {
    reasons.push("RSI data is unavailable");
  }

  score += scorebreakdown.rsiMomentum;

  // --------------------------------
  // 4. MACD analysis
  // --------------------------------

  const macd = momentum.macd;

  if (macd && Number.isFinite(macd.histogram)) {
    if (macd.histogram > 0) {
      reasons.push("MACD histogram is positive");
    } else if (macd.histogram < 0) {
      reasons.push("MACD histogram is negative");
    } else {
      reasons.push("MACD histogram is neutral");
    }
  } else {
    reasons.push("MACD data is unavailable");
  }

  // --------------------------------
  // 5. Long-term trend analysis
  // --------------------------------

  const sma200 = movingAverages.sma200;

  if (Number.isFinite(sma200)) {
    if (currentPrice > sma200) {
      reasons.push("Price is above SMA 200");
    } else {
      reasons.push("Price is below SMA 200");
    }
  }

  // --------------------------------
  // 6. Volatility observations
  // --------------------------------

  if (Number.isFinite(volatility?.atr14)) {
    reasons.push(`ATR 14 is ${volatility.atr14}`);
  }

  if (Number.isFinite(volatility?.annualizedVolatility)) {
    reasons.push(
      `Annualized volatility is ${volatility.annualizedVolatility}%`
    );
  }

  // --------------------------------
  // 7. Generate technical signal
  // --------------------------------

  let signal = "HOLD/WAIT";

  if (score >= 2) {
    signal = "BUY WATCH";
  } else if (score <= -2) {
    signal = "AVOID/REVIEW";
  }

  // --------------------------------
  // 8. Return analysis
  // --------------------------------

  return {
    price: currentPrice,

    indicators,

    score,

    scorebreakdown,

    signal,

    // These will be calculated later
    // using separate risk-management rules.
    entryPrice: null,
    stopLoss: null,
    targetPrice: null,

    reasons,

    analysedAt: new Date(),
  };
};
