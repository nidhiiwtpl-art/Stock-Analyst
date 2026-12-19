// Validate OHLCV candle data
export const validateOHLCV = (candles) => {
  const errors = [];
  const warnings = [];

  if (!Array.isArray(candles) || candles.length === 0) {
    return {
      isValid: false,
      errors: ["No OHLCV candles provided"],
      warnings: [],
      dataQuality: {
        totalCandles: 0,
        validCandles: 0,
        invalidCandles: 0,
      },
    };
  }

  const seenDates = new Set();
  let invalidCandles = 0;

  for (let i = 0; i < candles.length; i++) {
    const candle = candles[i];

    const { date, open, high, low, close, volume } = candle;

    let valid = true;

    // Date validation
    if (
      !date ||
      !Number.isFinite(Date.parse(date))
    ) {
      valid = false;
    }

    // Numeric validation
    if (
      !Number.isFinite(open) ||
      !Number.isFinite(high) ||
      !Number.isFinite(low) ||
      !Number.isFinite(close) ||
      !Number.isFinite(volume)
    ) {
      valid = false;
    }

    // Positive price validation
    if (
      open <= 0 ||
      high <= 0 ||
      low <= 0 ||
      close <= 0 ||
      volume < 0
    ) {
      valid = false;
    }

    // OHLC relationship validation
    if (
      high < low ||
      high < open ||
      high < close ||
      low > open ||
      low > close
    ) {
      valid = false;
    }

    // Duplicate date validation
    if (date && seenDates.has(date)) {
      valid = false;
    }

    if (date) {
      seenDates.add(date);
    }

    if (!valid) {
      invalidCandles++;
      errors.push(`Invalid candle at index ${i}: ${date || "Unknown date"}`);
    }
  }

  // Chronological order validation
  for (let i = 1; i < candles.length; i++) {
    const previousDate = Date.parse(candles[i - 1].date);
    const currentDate = Date.parse(candles[i].date);

    if (
      Number.isFinite(previousDate) &&
      Number.isFinite(currentDate) &&
      currentDate <= previousDate
    ) {
      warnings.push(
        `Candles are not in strictly chronological order at index ${i}`
      );
      break;
    }
  }

  const validCandles = candles.length - invalidCandles;

  if (validCandles < 200) {
    warnings.push(
      "Insufficient candles for SMA200 calculation"
    );
  }

  if (validCandles < 253) {
    warnings.push(
      "Insufficient candles for one-year return calculation"
    );
  }

  if (invalidCandles > 0) {
    warnings.push(
      `${invalidCandles} invalid candles detected`
    );
  }

  return {
    isValid: invalidCandles === 0,
    errors,
    warnings,
    dataQuality: {
      totalCandles: candles.length,
      validCandles,
      invalidCandles,
      sufficientForSMA200: validCandles >= 200,
      sufficientForOneYearReturn: validCandles >= 253,
    },
  };
};


// Validate calculated indicators
export const validateIndicators = (indicators, candleCount) => {
  const errors = [];
  const warnings = [];

  if (!indicators || typeof indicators !== "object") {
    return {
      isValid: false,
      errors: ["Invalid indicator object"],
      warnings: [],
    };
  }

  const checkValue = (name, value) => {
    // Null is allowed when insufficient data is available
    if (value === null || value === undefined) {
      warnings.push(`${name} is unavailable`);
      return;
    }

    if (
      typeof value !== "number" ||
      !Number.isFinite(value)
    ) {
      errors.push(`${name} contains an invalid numeric value`);
    }
  };

  const movingAverages = indicators.movingAverages || {};

  Object.entries(movingAverages).forEach(([name, value]) => {
    checkValue(name, value);
  });

  const momentum = indicators.momentum || {};

  checkValue("RSI14", momentum.rsi14);

  if (momentum.macd) {
    checkValue("MACD line", momentum.macd.line);
    checkValue("MACD signal", momentum.macd.signal);
    checkValue("MACD histogram", momentum.macd.histogram);
  } else {
    warnings.push("MACD is unavailable");
  }

  const volatility = indicators.volatility || {};

  checkValue("ATR14", volatility.atr14);
  checkValue("Daily volatility", volatility.dailyVolatility);
  checkValue("Annualized volatility", volatility.annualizedVolatility);

  if (volatility.bollingerBands) {
    checkValue("Bollinger upper", volatility.bollingerBands.upper);
    checkValue("Bollinger middle", volatility.bollingerBands.middle);
    checkValue("Bollinger lower", volatility.bollingerBands.lower);
  } else {
    warnings.push("Bollinger Bands are unavailable");
  }

  const returns = indicators.returns || {};

  Object.entries(returns).forEach(([name, value]) => {
    checkValue(`${name} return`, value);
  });

  // RSI must be between 0 and 100
  if (
    typeof momentum.rsi14 === "number" &&
    (momentum.rsi14 < 0 || momentum.rsi14 > 100)
  ) {
    errors.push("RSI14 must be between 0 and 100");
  }

  // Bollinger Band relationship
  const bands = volatility.bollingerBands;

  if (
    bands &&
    Number.isFinite(bands.upper) &&
    Number.isFinite(bands.middle) &&
    Number.isFinite(bands.lower) &&
    !(bands.upper >= bands.middle && bands.middle >= bands.lower)
  ) {
    errors.push("Invalid Bollinger Bands relationship");
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    candleCount,
  };
};