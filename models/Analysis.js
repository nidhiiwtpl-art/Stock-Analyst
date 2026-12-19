import mongoose from "mongoose";

const analysisSchema = new mongoose.Schema(
  {
    symbol: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      unique: true,
    },

    price: { type: Number, required: true },

    // Results received from indicators.js
    indicators: {
      movingAverages: {
        sma20: Number,
        sma50: Number,
        sma200: Number,
        ema12: Number,
        ema26: Number,
      },

      momentum: {
        rsi14: Number,
        macd: {
          line: Number,
          signal: Number,
          histogram: Number,
        },
      },

      volatility: {
        bollingerBands: {
          upper: Number,
          middle: Number,
          lower: Number,
          pb: Number,
          bandwidth: Number,
        },
        atr14: Number,
        dailyVolatility: Number,
        annualizedVolatility: Number,
      },

      returns: {
        oneMonth: Number,
        threeMonths: Number,
        sixMonths: Number,
        oneYear: Number,
      },
    },

    // Results received from analysisEngine.js
    score: {
      type: Number,
      required: true,
    },

    scorebreakdown: {
      priceabovesma20: Number,
      sma20abovesma50: Number,
      priceabovesma200: Number,
      rsiMomentum: Number,
      macdMomentum: Number,
    },

    scoreCoverage: Number,
    normalizedScore: Number,
    availableFactors: Number,
    
    // Results received from fundamentalAnalysisEngine.js
    fundamentalAnalysis: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    
    signal: {
      type: String,
      enum: ["BUY WATCH", "HOLD/WAIT", "AVOID/REVIEW"],
      required: true,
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
