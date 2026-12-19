
import mongoose from "mongoose";

const FundamentalSchema = new mongoose.Schema(
  {
    // Stock identification
    symbol: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      unique: true,
      index: true,
    },

    // Raw fundamental datasets
    data: {
      quarter_results: {
        type: mongoose.Schema.Types.Mixed,
        default: null,
      },

      yoy_results: {
        type: mongoose.Schema.Types.Mixed,
        default: null,
      },

      balancesheet: {
        type: mongoose.Schema.Types.Mixed,
        default: null,
      },

      cashflow: {
        type: mongoose.Schema.Types.Mixed,
        default: null,
      },

      ratios: {
        type: mongoose.Schema.Types.Mixed,
        default: null,
      },

      shareholding_pattern_quarterly: {
        type: mongoose.Schema.Types.Mixed,
        default: null,
      },

      shareholding_pattern_yearly: {
        type: mongoose.Schema.Types.Mixed,
        default: null,
      },
    },

    // Fundamental data validation
    validation: {
      isValid: {
        type: Boolean,
        default: false,
      },

      errors: {
        type: [String],
        default: [],
      },

      warnings: {
        type: [String],
        default: [],
      },

      dataQuality: {
        type: mongoose.Schema.Types.Mixed,
        default: {},
      },
    },

    // API fetch errors, if any
    fetchErrors: {
      type: [String],
      default: [],
    },

    // Data timestamps
    fetchedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

const Fundamental =
  mongoose.models.Fundamental ||
  mongoose.model("Fundamental", FundamentalSchema);

export default Fundamental;
