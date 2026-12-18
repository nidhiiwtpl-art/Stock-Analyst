import mongoose from "mongoose";

const analysisSchema = new mongoose.Schema(
  {
    symbol: {
      type: String,
      uppercase: true,
      trim: true,
    },
    price: Number,
    indicators: {
      sma20: Number,
      sma50: Number,
      rsi: Number,
      atr: Number,
    },
    score: Number,
    scorebreakdown: {
      priceabovesma20: Number,
      sma20abovesma50: Number,
      rsiMomentum: Number,
    },
    signal: {
      type: String,
      enum: ["BUY WATCH", "HOLD/WAIT", "AVOID/REVIEW"],
    },
    entryPrice: Number,
    stopLoss: Number,
    targetPrice: Number,
    reasons: [String],
    analysedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true },
);

export default mongoose.models.Analysis ||
  mongoose.model("Analysis", analysisSchema);
