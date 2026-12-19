
import { getTejHq } from "@/lib/tejhq";

export const getStockOHLCV = async ({
  symbol,
  exchange = "nse",
  from,
  to,
}) => {
  if (!symbol || typeof symbol !== "string") {
    throw new Error("Valid stock symbol is required");
  }

  exchange = exchange.toLowerCase();

  if (!["nse", "bse"].includes(exchange)) {
    throw new Error("Exchange must be nse or bse");
  }

  const response = await getTejHq(
    `/v1/ohlcv/${exchange}/${symbol.toUpperCase()}`,
    { from, to }
  );

  if (!Array.isArray(response?.data) || response.data.length === 0) {
    throw new Error("No historical OHLCV data available");
  }

  const candlesByDate = new Map();

  for (const candle of response.data) {
    const { date } = candle;

    const open = Number(candle.open);
    const high = Number(candle.high);
    const low = Number(candle.low);
    const close = Number(candle.close);
    const volume = Number(candle.volume);

    if (
      !date ||
      !Number.isFinite(Date.parse(date)) ||
      !Number.isFinite(open) ||
      !Number.isFinite(high) ||
      !Number.isFinite(low) ||
      !Number.isFinite(close) ||
      !Number.isFinite(volume) ||
      open <= 0 ||
      high <= 0 ||
      low <= 0 ||
      close <= 0 ||
      volume < 0 ||
      high < low ||
      high < open ||
      high < close ||
      low > open ||
      low > close
    ) {
      continue;
    }

    candlesByDate.set(date, {
      date,
      open,
      high,
      low,
      close,
      volume,
    });
  }

  const candles = [...candlesByDate.values()].sort(
    (a, b) => new Date(a.date) - new Date(b.date)
  );

  if (candles.length === 0) {
    throw new Error("No valid OHLCV candles available");
  }

  return candles;
};
